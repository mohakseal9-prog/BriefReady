import {Navigate,useLocation} from 'react-router-dom';
import {useAuth} from './AuthContext';
export function ProtectedRoute({children}:{children:React.ReactNode}){const{user,loading}=useAuth();const location=useLocation();if(loading)return <div className="grid min-h-screen place-items-center">Loading…</div>;if(!user)return <Navigate to={`/signin?next=${encodeURIComponent(`${location.pathname}${location.search}`)}`} replace/>;return <>{children}</>}
