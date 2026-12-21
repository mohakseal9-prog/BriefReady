import {Navigate,useLocation} from 'react-router-dom';
import {useAuth,type UserRole} from './AuthContext';

export function ProtectedRoute({children,roles}:{children:React.ReactNode;roles?:UserRole[]}){
 const{user,loading,role}=useAuth();const location=useLocation();
 if(loading)return <div className="grid min-h-screen place-items-center">Loading…</div>;
 if(!user)return <Navigate to={`/signin?next=${encodeURIComponent(location.pathname)}`} replace/>;
 if(roles&&(!role||!roles.includes(role)))return <Navigate to={role==='Client'?'/join?role=client':'/dashboard'} replace/>;
 return <>{children}</>;
}

export function FreelancerRoute({children}:{children:React.ReactNode}){
 const{user,loading,role}=useAuth();
 if(user&&loading)return <div className="grid min-h-screen place-items-center">Loading…</div>;
 if(user&&(!role||role==='Client'))return <Navigate to="/join?role=client" replace/>;
 return <>{children}</>;
}
