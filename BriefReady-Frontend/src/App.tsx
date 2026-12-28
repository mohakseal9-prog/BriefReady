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
import {ClientBriefPage} from './pages/ClientBriefPage';
import {ClientDashboardPage} from './pages/ClientDashboardPage';
import {AccountPage} from './pages/AccountPage';

function RoutedApp(){
 const location=useLocation();
 const clientPage=location.pathname.startsWith('/clarify/');
 return <>{!clientPage&&<Navbar/>}<Routes>
  <Route path="/" element={<HomePage/>}/>
  <Route path="/signin" element={<SignInPage/>}/><Route path="/signup" element={<SignUpPage/>}/><Route path="/forgot-password" element={<ForgotPasswordPage/>}/>
<<<<<<< HEAD
  <Route path="/join" element={<JoinPage/>}/><Route path="/client/brief/:id" element={<ProtectedRoute><ClientBriefPage/></ProtectedRoute>}/>
=======
  <Route path="/join" element={<ProtectedRoute access="client"><Navigate to="/client/dashboard" replace/></ProtectedRoute>}/><Route path="/client/dashboard" element={<ProtectedRoute access="client"><ClientDashboardPage/></ProtectedRoute>}/><Route path="/client/brief/:id" element={<ProtectedRoute access="client"><ClientBriefPage/></ProtectedRoute>}/>
>>>>>>> 8a7fbeb46c3b934229bef0fe55fd3850717c9f3e
  <Route path="/email" element={<ProtectedRoute><WorkflowPage><EmailInputPage/></WorkflowPage></ProtectedRoute>}/>
  <Route path="/analysis" element={<ProtectedRoute><WorkflowPage><AnalysisProgressPage/></WorkflowPage></ProtectedRoute>}/>
  <Route path="/review" element={<ProtectedRoute><WorkflowPage><SideBySideReviewPage/></WorkflowPage></ProtectedRoute>}/>
  <Route path="/brief" element={<ProtectedRoute><BriefPage/></ProtectedRoute>}/>
  <Route path="/brief/editor" element={<ProtectedRoute><WorkflowPage><BriefEditorPage/></WorkflowPage></ProtectedRoute>}/>
  <Route path="/brief/editor/:id" element={<ProtectedRoute><WorkflowPage><BriefEditorPage/></WorkflowPage></ProtectedRoute>}/>
  <Route path="/dashboard" element={<ProtectedRoute><DashboardPage/></ProtectedRoute>}/>
  <Route path="/segmentation" element={<ProtectedRoute><WorkflowPage><SegmentationReportPage/></WorkflowPage></ProtectedRoute>}/>
  <Route path="/settings" element={<Navigate to="/account" replace/>}/>
  <Route path="/account" element={<ProtectedRoute access="any"><AccountPage/></ProtectedRoute>}/>
  <Route path="/clarify/:token" element={<ProtectedRoute><ClarificationFormPage/></ProtectedRoute>}/>
  <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes></>;
}
function WorkflowPage({children}:{children:React.ReactNode}){return <main className="workflow-page min-h-[calc(100vh-76px)] px-4 py-7 sm:px-7 sm:py-9">{children}</main>}
export function App(){return <BrowserRouter><AuthProvider><RoutedApp/></AuthProvider></BrowserRouter>}
