import {useState} from 'react';
import {useInfiniteQuery,useMutation,useQuery,useQueryClient} from '@tanstack/react-query';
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
type ExploreComment={
 id:string;
 text:string;
 authorFirstName:string;
 createdAt:string;
 isMine:boolean;
};
type ExploreCommentsResponse={comments:ExploreComment[]};

const formatDate=(value:string)=>new Date(value).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});

function ShareForm({onClose}:{onClose:()=>void}){
 const{user}=useAuth();
 const queryClient=useQueryClient();
 const[error,setError]=useState('');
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
  const confirmed=data.get('confirmed')==='on';
  if(!confirmed){setError('Confirm that private details were removed before sharing.');return}
  mutation.mutate({
   title:String(data.get('title')||'').trim(),
   category:String(data.get('category')||'').trim(),
   emailText:String(data.get('emailText')||'').trim(),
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
    <label className="text-xs font-semibold text-text">Title<Input name="title" required maxLength={120} placeholder="Project request title"/></label>
    <label className="text-xs font-semibold text-text">Category<Input name="category" required maxLength={80} placeholder="e.g. Brand design"/></label>
   </div>
   <label className="block text-xs font-semibold text-text">Pasted email<textarea name="emailText" required maxLength={5000} rows={8} placeholder="Paste the email..." className="mt-2 w-full rounded-lg border border-border bg-surface px-3.5 py-3 text-sm text-text placeholder:text-muted/70 transition focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"/></label>
   <label className="flex items-start gap-3 text-sm text-text"><input name="confirmed" type="checkbox" required className="mt-0.5 h-4 w-4 accent-teal"/><span>I removed client names, contacts and private details.</span></label>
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
 const[error,setError]=useState('');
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
   queryClient.invalidateQueries({queryKey:['explore-comments',post.id]});
   queryClient.invalidateQueries({queryKey:['explore-feed']});
  }
 });
 const deletePost=useMutation({
  mutationFn:async()=>{
   if(!user)throw new Error('Sign in to delete this post.');
   return apiFetch(`/explore/${encodeURIComponent(post.id)}`,{method:'DELETE'},await user.getIdToken());
  },
  onSuccess:()=>queryClient.invalidateQueries({queryKey:['explore-feed']})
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
  <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-text">{post.emailText}</p>
  <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(value=>!value)} className="mt-5 text-sm font-semibold text-tealink">{expanded?'Hide comments':'Comments'} ({post.commentCount})</button>
  {expanded&&<div className="mt-4 border-t border-border pt-4">
   {comments.isPending&&<p className="text-sm text-muted">Loading comments…</p>}
   {comments.isError&&<p role="alert" className="text-sm text-red-600">Unable to load comments.</p>}
   {comments.data?.comments.length===0&&<p className="text-sm text-muted">No comments yet.</p>}
   {comments.data?.comments.map(comment=><div key={comment.id} className="mb-3 rounded-lg bg-surfaceLight p-3">
    <div className="flex items-start justify-between gap-3"><p className="text-xs font-semibold text-navy">{comment.authorFirstName} · {formatDate(comment.createdAt)}</p>{comment.isMine&&<button type="button" disabled={deleteComment.isPending} onClick={()=>{if(window.confirm('Delete this comment?'))deleteComment.mutate(comment.id)}} className="text-xs font-semibold text-muted hover:text-red-600">Delete</button>}</div>
    <p className="mt-2 whitespace-pre-wrap text-sm leading-5 text-text">{comment.text}</p>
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
 const[shareOpen,setShareOpen]=useState(false);
 const feed=useInfiniteQuery({
  queryKey:['explore-feed',user?.uid],
  queryFn:async({pageParam}:{pageParam:string|undefined})=>{
   if(!user)throw new Error('Sign in to view Explore.');
   const cursor=pageParam?`?cursor=${encodeURIComponent(pageParam)}`:'';
   return apiFetch<ExploreFeedResponse>(`/explore${cursor}`,{},await user.getIdToken());
  },
  initialPageParam:undefined as string|undefined,
  getNextPageParam:(lastPage:ExploreFeedResponse)=>lastPage.nextCursor,
  enabled:!!user
 });
 const posts=feed.data?.pages.flatMap(page=>page.posts)||[];
 return <div className="mx-auto max-w-5xl">
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
   <div><p className="mb-2 text-[10px] font-bold uppercase tracking-[.15em] text-tealink">FREELANCER EXCHANGE</p><h1 className="font-heading text-3xl font-semibold text-navy">Explore</h1><p className="mt-2 text-sm text-muted">Learn from emails freelancers chose to share.</p></div>
   <Button type="button" onClick={()=>setShareOpen(value=>!value)}>{shareOpen?'Close share form':'Share an email'}</Button>
  </div>
  {shareOpen&&<ShareForm onClose={()=>setShareOpen(false)}/>}
  {feed.isPending&&<Card className="p-6 text-sm text-muted">Loading shared emails…</Card>}
  {feed.isError&&<Card className="p-6"><p role="alert" className="text-sm text-red-600">{feed.error instanceof Error?feed.error.message:'Unable to load shared emails.'}</p><Button type="button" variant="secondary" className="mt-4" onClick={()=>feed.refetch()}>Try again</Button></Card>}
  {!feed.isPending&&!feed.isError&&posts.length===0&&<Card className="p-6 text-sm text-muted">No shared emails yet.</Card>}
  <div className="space-y-4">{posts.map(post=><PostCard key={post.id} post={post}/>)}</div>
  {feed.hasNextPage&&<div className="mt-6 flex justify-center"><Button type="button" variant="secondary" disabled={feed.isFetchingNextPage} onClick={()=>feed.fetchNextPage()}>{feed.isFetchingNextPage?'Loading…':'Load more'}</Button></div>}
 </div>;
}
