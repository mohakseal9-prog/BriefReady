import {useState} from 'react';
import {useInfiniteQuery,useMutation,useQuery,useQueryClient} from '@tanstack/react-query';
import {Navigate,useLocation} from 'react-router-dom';
import {apiFetch} from '../api/client';
import {useAuth} from '../auth/AuthContext';
import {Button} from '../components/ui/Button';
import {Card} from '../components/ui/Card';
import {Input} from '../components/ui/Input';

type ExplorePost={
 id:string;
 title:string;
 category:string;
 emailText:string;
 authorFirstName:string;
 createdAt:string;
 commentCount:number;
 isMine:boolean;
};
type ExploreFeedResponse={posts:ExplorePost[];nextCursor?:string};
type ExploreReply={id:string;text:string;authorFirstName:string;createdAt:string;isMine:boolean};
type ExploreComment={
 id:string;
 text:string;
 authorFirstName:string;
 createdAt:string;
 isMine:boolean;
 replies:ExploreReply[];
};
type ExploreCommentsResponse={comments:ExploreComment[]};
type ShareDraft={title?:string;category?:string;emailText?:string;clientName?:string};

const formatDate=(value:string)=>new Date(value).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
const redactClientName=(value:string,name:string)=>{
 const tokens=[...new Set(name.trim().split(/[\s,;]+/).map(token=>token.replace(/[^\p{L}\p{N}'’-]/gu,'')).filter(token=>token.length>1))].sort((a,b)=>b.length-a.length);
 let redacted=value;
 for(const token of tokens){
  const escaped=token.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  redacted=redacted.replace(new RegExp(`(^|[^\\p{L}\\p{N}_])${escaped}(?=$|[^\\p{L}\\p{N}_])`,'giu'),'$1###');
 }
 return redacted.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/giu,'########');
};

function ShareForm({onClose,initialValues}:{onClose:()=>void;initialValues?:ShareDraft}){
 const{user}=useAuth();
 const queryClient=useQueryClient();
 const[error,setError]=useState('');
 const[confirmed,setConfirmed]=useState(false);
 const[clientName,setClientName]=useState(initialValues?.clientName||'');
 const[emailText,setEmailText]=useState(initialValues?.emailText||'');
 const mutation=useMutation({
  mutationFn:async(input:{title:string;category:string;emailText:string;confirmed:boolean})=>{
   if(!user)throw new Error('Sign in to share an email.');
   const token=await user.getIdToken();
   return apiFetch('/explore',{method:'POST',body:JSON.stringify(input)},token);
  },
  onSuccess:()=>{
   queryClient.invalidateQueries({queryKey:['explore-feed']});
   onClose();
  },
  onError:(cause)=>setError(cause instanceof Error?cause.message:'Unable to share this email.')
 });
 const submit=(event:React.FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  setError('');
  const data=new FormData(event.currentTarget);
  if(!confirmed){setError('Confirm that private details were removed before sharing.');return}
  if(!clientName.trim()){setError('Enter the client name so it can be hidden before sharing.');return}
  mutation.mutate({
   title:redactClientName(String(data.get('title')||'').trim(),clientName),
   category:redactClientName(String(data.get('category')||'').trim(),clientName),
   emailText:redactClientName(emailText.trim(),clientName),
   confirmed
  });
 };
 return <Card className="mb-6 p-5 sm:p-6">
  <div className="mb-5 flex items-start justify-between gap-4">
   <div><h2 className="font-heading text-xl font-semibold text-navy">Share an email</h2><p className="mt-1 text-sm text-muted">Share a useful example with other freelancers.</p></div>
   <button type="button" onClick={onClose} className="text-sm font-semibold text-muted hover:text-navy">Close</button>
  </div>
  <form onSubmit={submit} className="space-y-4">
   <div className="grid gap-4 sm:grid-cols-2">
    <label className="text-xs font-semibold text-text">Title<Input name="title" defaultValue={initialValues?.title||''} required maxLength={120} placeholder="Project request title"/></label>
    <label className="text-xs font-semibold text-text">Category<Input name="category" defaultValue={initialValues?.category||''} required maxLength={80} placeholder="e.g. Brand design"/></label>
   </div>
   <label className="block text-xs font-semibold text-text">Client name(s) to hide<Input name="clientName" value={clientName} onChange={event=>setClientName(event.target.value)} required maxLength={120} placeholder="e.g. Riley Chen"/><span className="mt-1 block font-normal text-muted">Enter the name as it appears in the email. Each name word and any email addresses in the shared text will be replaced with ###.</span></label>
   <label className="block text-xs font-semibold text-text">Pasted email<textarea name="emailText" value={emailText} onChange={event=>setEmailText(event.target.value)} required maxLength={5000} rows={8} placeholder="Paste the email..." className="mt-2 w-full rounded-lg border border-border bg-surface px-3.5 py-3 text-sm text-text placeholder:text-muted/70 transition focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/></label>
   <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition ${confirmed?'border-teal bg-teal/5':'border-border bg-surface'}`}><input name="confirmed" type="checkbox" checked={confirmed} onChange={event=>{const checked=event.target.checked;setConfirmed(checked);setError('');if(checked&&clientName.trim())setEmailText(current=>redactClientName(current,clientName))}} required className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-teal"/><span><span className="block font-semibold text-text">Hide the client name and confirm the email is safe to share.</span><span className="mt-1 block text-xs font-normal text-muted">Checking this redacts the entered name and email addresses from the shared title, category and email. Review other private details before sharing.</span></span></label>
   {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
   <div className="flex justify-end"><Button type="submit" disabled={mutation.isPending}>{mutation.isPending?'Sharing…':'Share email'}</Button></div>
  </form>
 </Card>;
}

function PostCard({post}:{post:ExplorePost}){
 const{user}=useAuth();
 const queryClient=useQueryClient();
 const[expanded,setExpanded]=useState(false);
 const[commentText,setCommentText]=useState('');
 const[replyingTo,setReplyingTo]=useState<string|null>(null);
 const[replyTexts,setReplyTexts]=useState<Record<string,string>>({});
 const[error,setError]=useState('');
 const[deleteError,setDeleteError]=useState('');
 const comments=useQuery({
  queryKey:['explore-comments',post.id,user?.uid],
  queryFn:async()=>{
   if(!user)throw new Error('Sign in to read comments.');
   return apiFetch<ExploreCommentsResponse>(`/explore/${encodeURIComponent(post.id)}/comments`,{},await user.getIdToken());
  },
  enabled:expanded&&!!user
 });
 const commentMutation=useMutation({
  mutationFn:async(text:string)=>{
   if(!user)throw new Error('Sign in to comment.');
   return apiFetch(`/explore/${encodeURIComponent(post.id)}/comments`,{method:'POST',body:JSON.stringify({text})},await user.getIdToken());
  },
  onSuccess:()=>{
   setCommentText('');
   setError('');
   queryClient.invalidateQueries({queryKey:['explore-comments',post.id]});
   queryClient.invalidateQueries({queryKey:['explore-feed']});
  },
  onError:(cause)=>setError(cause instanceof Error?cause.message:'Unable to add your comment.')
 });
 const deleteComment=useMutation({
  mutationFn:async(commentId:string)=>{
   if(!user)throw new Error('Sign in to delete a comment.');
   return apiFetch(`/explore/${encodeURIComponent(post.id)}/comments/${encodeURIComponent(commentId)}`,{method:'DELETE'},await user.getIdToken());
  },
  onSuccess:()=>{
   setError('');
   queryClient.invalidateQueries({queryKey:['explore-comments',post.id]});
   queryClient.invalidateQueries({queryKey:['explore-feed']});
  },
  onError:(cause)=>setError(cause instanceof Error?cause.message:'Unable to delete this comment.')
 });
 const addReply=useMutation({
  mutationFn:async(input:{commentId:string;text:string})=>{
   if(!user)throw new Error('Sign in to reply.');
   return apiFetch(`/explore/${encodeURIComponent(post.id)}/comments/${encodeURIComponent(input.commentId)}/replies`,{method:'POST',body:JSON.stringify({text:input.text})},await user.getIdToken());
  },
  onSuccess:(_,input)=>{
   setReplyTexts(current=>({...current,[input.commentId]:''}));
   setReplyingTo(null);
   setError('');
   queryClient.invalidateQueries({queryKey:['explore-comments',post.id]});
  },
  onError:(cause)=>setError(cause instanceof Error?cause.message:'Unable to add your reply.')
 });
 const deleteReply=useMutation({
  mutationFn:async(input:{commentId:string;replyId:string})=>{
   if(!user)throw new Error('Sign in to delete a reply.');
   return apiFetch(`/explore/${encodeURIComponent(post.id)}/comments/${encodeURIComponent(input.commentId)}/replies/${encodeURIComponent(input.replyId)}`,{method:'DELETE'},await user.getIdToken());
  },
  onSuccess:()=>{
   setError('');
   queryClient.invalidateQueries({queryKey:['explore-comments',post.id]});
  },
  onError:(cause)=>setError(cause instanceof Error?cause.message:'Unable to delete this reply.')
 });
 const deletePost=useMutation({
  mutationFn:async()=>{
   if(!user)throw new Error('Sign in to delete this post.');
   return apiFetch(`/explore/${encodeURIComponent(post.id)}`,{method:'DELETE'},await user.getIdToken());
  },
  onSuccess:()=>{
   setDeleteError('');
   queryClient.invalidateQueries({queryKey:['explore-feed']});
  },
  onError:(cause)=>setDeleteError(cause instanceof Error?cause.message:'Unable to delete this email.')
 });
 const submitComment=(event:React.FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  const text=commentText.trim();
  if(text)commentMutation.mutate(text);
 };
 return <Card className="p-5 sm:p-6">
  <div className="flex items-start justify-between gap-4">
   <div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-tealink">{post.category}</p><h2 className="mt-2 font-heading text-xl font-semibold text-navy">{post.title}</h2><p className="mt-1 text-xs text-muted">Shared by {post.authorFirstName} · {formatDate(post.createdAt)}</p></div>
   {post.isMine&&<button type="button" disabled={deletePost.isPending} onClick={()=>{if(window.confirm('Delete this shared email?'))deletePost.mutate()}} className="text-xs font-semibold text-muted hover:text-red-600">{deletePost.isPending?'Deleting…':'Delete'}</button>}
  </div>
  {deleteError&&<p role="alert" className="mt-3 text-sm text-red-600">{deleteError}</p>}
  <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-text">{post.emailText}</p>
  <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(value=>!value)} className="mt-5 text-sm font-semibold text-tealink">{expanded?'Hide comments':'Comments'} ({post.commentCount})</button>
  {expanded&&<div className="mt-4 border-t border-border pt-4">
   {comments.isPending&&<p className="text-sm text-muted">Loading comments…</p>}
   {comments.isError&&<p role="alert" className="text-sm text-red-600">Unable to load comments.</p>}
   {comments.data?.comments.length===0&&<p className="text-sm text-muted">No comments yet.</p>}
   {comments.data?.comments.map(comment=><div key={comment.id} className="mb-3 rounded-lg bg-surfaceLight p-3">
    <div className="flex items-start justify-between gap-3"><p className="text-xs font-semibold text-navy">{comment.authorFirstName} · {formatDate(comment.createdAt)}</p>{comment.isMine&&<button type="button" disabled={deleteComment.isPending} onClick={()=>{if(window.confirm('Delete this comment and its replies?'))deleteComment.mutate(comment.id)}} className="text-xs font-semibold text-muted hover:text-red-600">Delete</button>}</div>
    <p className="mt-2 whitespace-pre-wrap text-sm leading-5 text-text">{comment.text}</p>
    {comment.replies?.map(reply=><div key={reply.id} className="ml-4 mt-3 border-l-2 border-teal/20 pl-3">
     <div className="flex items-start justify-between gap-3"><p className="text-xs font-semibold text-navy">{reply.authorFirstName} · {formatDate(reply.createdAt)}</p>{reply.isMine&&<button type="button" disabled={deleteReply.isPending} onClick={()=>{if(window.confirm('Delete this reply?'))deleteReply.mutate({commentId:comment.id,replyId:reply.id})}} className="text-xs font-semibold text-muted hover:text-red-600">Delete</button>}</div>
     <p className="mt-1 whitespace-pre-wrap text-sm leading-5 text-text">{reply.text}</p>
    </div>)}
    <button type="button" onClick={()=>{setError('');setReplyingTo(current=>current===comment.id?null:comment.id)}} className="mt-3 text-xs font-semibold text-tealink">{replyingTo===comment.id?'Cancel reply':'Reply'}</button>
    {replyingTo===comment.id&&<form onSubmit={event=>{event.preventDefault();const text=(replyTexts[comment.id]||'').trim();if(text)addReply.mutate({commentId:comment.id,text})}} className="mt-2 flex items-end gap-3">
     <label className="flex-1 text-xs font-semibold text-text">Your reply<textarea value={replyTexts[comment.id]||''} onChange={event=>setReplyTexts(current=>({...current,[comment.id]:event.target.value}))} required maxLength={500} rows={2} placeholder="Reply to this comment..." className="mt-2 w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-text placeholder:text-muted/70 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/></label>
     <Button type="submit" disabled={addReply.isPending||!(replyTexts[comment.id]||'').trim()}>{addReply.isPending?'Sending…':'Reply'}</Button>
    </form>}
   </div>)}
   <form onSubmit={submitComment} className="mt-4 flex items-end gap-3">
    <label className="flex-1 text-xs font-semibold text-text">Add a comment<textarea value={commentText} onChange={event=>setCommentText(event.target.value)} required maxLength={500} rows={2} placeholder="Add a helpful comment..." className="mt-2 w-full rounded-lg border border-border bg-surface px-3.5 py-2 text-sm text-text placeholder:text-muted/70 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/></label>
    <Button type="submit" disabled={commentMutation.isPending||!commentText.trim()}>{commentMutation.isPending?'Adding…':'Add'}</Button>
   </form>
   {error&&<p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
  </div>}
 </Card>;
}

export function ExplorePage(){
 const{user}=useAuth();
 const location=useLocation();
 const shareDraft=(location.state as {shareDraft?:ShareDraft}|null)?.shareDraft;
 const[shareOpen,setShareOpen]=useState(Boolean(shareDraft));
 const account=useQuery({
  queryKey:['explore-account',user?.uid],
  queryFn:async()=>{
   if(!user)throw new Error('Sign in to view Explore.');
   return apiFetch<{role?:string}>('/account',{},await user.getIdToken());
  },
  enabled:!!user
 });
 const freelancerAccount=account.data?.role==='Freelancer';
 const feed=useInfiniteQuery({
  queryKey:['explore-feed',user?.uid],
  queryFn:async({pageParam}:{pageParam:string|undefined})=>{
   if(!user)throw new Error('Sign in to view Explore.');
   const cursor=pageParam?`?cursor=${encodeURIComponent(pageParam)}`:'';
   return apiFetch<ExploreFeedResponse>(`/explore${cursor}`,{},await user.getIdToken());
  },
  initialPageParam:undefined as string|undefined,
  getNextPageParam:(lastPage:ExploreFeedResponse)=>lastPage.nextCursor,
  enabled:!!user&&freelancerAccount
 });
 const posts=feed.data?.pages.flatMap(page=>page.posts)||[];
 if(account.isPending)return <Card className="mx-auto max-w-5xl p-6 text-sm text-muted">Checking freelancer access…</Card>;
 if(account.isError)return <Card className="mx-auto max-w-5xl p-6"><p role="alert" className="text-sm text-red-600">Could not verify your freelancer account. Please sign in again.</p><a href="/signin?next=%2Fexplore" className="mt-4 inline-block text-sm font-semibold text-tealink">Sign in</a></Card>;
 if(!freelancerAccount)return <Navigate to="/client/dashboard" replace/>;
 return <div className="mx-auto max-w-5xl">
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
   <div><p className="mb-2 text-[10px] font-bold uppercase tracking-[.15em] text-tealink">FREELANCER EXCHANGE</p><h1 className="font-heading text-3xl font-semibold text-navy">Explore</h1><p className="mt-2 text-sm text-muted">Learn from emails freelancers chose to share.</p></div>
   <Button type="button" onClick={()=>setShareOpen(value=>!value)}>{shareOpen?'Close share form':'Share an email'}</Button>
  </div>
  {shareOpen&&<ShareForm key={shareDraft?`${shareDraft.title}:${shareDraft.emailText}`:'manual'} initialValues={shareDraft} onClose={()=>setShareOpen(false)}/>}
  {feed.isPending&&<Card className="p-6 text-sm text-muted">Loading shared emails…</Card>}
  {feed.isError&&<Card className="p-6"><p role="alert" className="text-sm text-red-600">{feed.error instanceof Error?feed.error.message:'Unable to load shared emails.'}</p><Button type="button" variant="secondary" className="mt-4" onClick={()=>feed.refetch()}>Try again</Button></Card>}
  {!feed.isPending&&!feed.isError&&posts.length===0&&<Card className="p-6 text-sm text-muted">No shared emails yet.</Card>}
  <div className="space-y-4">{posts.map(post=><PostCard key={post.id} post={post}/>)}</div>
  {feed.hasNextPage&&<div className="mt-6 flex justify-center"><Button type="button" variant="secondary" disabled={feed.isFetchingNextPage} onClick={()=>feed.fetchNextPage()}>{feed.isFetchingNextPage?'Loading…':'Load more'}</Button></div>}
 </div>;
}
