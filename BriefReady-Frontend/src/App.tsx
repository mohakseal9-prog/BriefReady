import {BrowserRouter,Navigate,Route,Routes,useLocation} from 'react-router-dom';
import {Navbar} from './components/Navbar';
import {HomePage} from './pages/HomePage';
import {BriefPage} from './pages/BriefPage';
import {DashboardPage} from './pages/DashboardPage';
import {EmailInputPage} from './pages/EmailInputPage';
import {AnalysisProgressPage} from './pages/AnalysisProgressPage';
import {SideBySideReviewPage} from './pages/SideBySideReviewPage';
import {SegmentationReportPage} from './pages/SegmentationReportPage';
import {BriefEditorPage} from './pages/BriefEditorPage';
import {ClarificationFormPage} from './pages/ClarificationFormPage';
import {AuthProvider} from './auth/AuthContext';
import {ProtectedRoute} from './auth/ProtectedRoute';
import {SignInPage,SignUpPage,ForgotPasswordPage} from './pages/AuthPages';
import {JoinPage} from './pages/JoinPage';
import {ClientBriefPage} from './pages/ClientBriefPage';
import {AccountPage} from './pages/AccountPage';

function RoutedApp(){
 const location=useLocation();
 const clientPage=location.pathname.startsWith('/clarify/')||location.pathname.startsWith('/client/brief/');
 return <>{!clientPage&&<Navbar/>}<Routes>
  <Route path="/" element={<HomePage/>}/>
  <Route path="/signin" element={<SignInPage/>}/><Route path="/signup" element={<SignUpPage/>}/><Route path="/forgot-password" element={<ForgotPasswordPage/>}/>
  <Route path="/join" element={<JoinPage/>}/><Route path="/client/brief/:id" element={<ClientBriefPage/>}/>
  <Route path="/email" element={<WorkflowPage><EmailInputPage/></WorkflowPage>}/>
  <Route path="/analysis" element={<WorkflowPage><AnalysisProgressPage/></WorkflowPage>}/>
  <Route path="/review" element={<WorkflowPage><SideBySideReviewPage/></WorkflowPage>}/>
  <Route path="/brief" element={<ProtectedRoute><BriefPage/></ProtectedRoute>}/>
  <Route path="/brief/editor" element={<WorkflowPage><BriefEditorPage/></WorkflowPage>}/>
  <Route path="/brief/editor/:id" element={<WorkflowPage><BriefEditorPage/></WorkflowPage>}/>
  <Route path="/dashboard" element={<ProtectedRoute><DashboardPage/></ProtectedRoute>}/>
  <Route path="/segmentation" element={<ProtectedRoute><WorkflowPage><SegmentationReportPage/></WorkflowPage></ProtectedRoute>}/>
  <Route path="/settings" element={<Navigate to="/account" replace/>}/>
  <Route path="/account" element={<ProtectedRoute><AccountPage/></ProtectedRoute>}/>
  <Route path="/clarify/:token" element={<ClarificationFormPage/>}/>
  <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes></>;
}
function WorkflowPage({children}:{children:React.ReactNode}){return <main className="workflow-page min-h-[calc(100vh-76px)] px-4 py-7 sm:px-7 sm:py-9">{children}</main>}
export function App(){return <BrowserRouter><AuthProvider><RoutedApp/></AuthProvider></BrowserRouter>}
