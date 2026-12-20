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
import {SettingsTeamPage} from './pages/SettingsTeamPage';
import {ClarificationFormPage} from './pages/ClarificationFormPage';

function RoutedApp(){
 const location=useLocation();
 const clientPage=location.pathname.startsWith('/clarify/');
 return <>{!clientPage&&<Navbar/>}<Routes>
  <Route path="/" element={<HomePage/>}/>
  <Route path="/email" element={<WorkflowPage><EmailInputPage/></WorkflowPage>}/>
  <Route path="/analysis" element={<WorkflowPage><AnalysisProgressPage/></WorkflowPage>}/>
  <Route path="/review" element={<WorkflowPage><SideBySideReviewPage/></WorkflowPage>}/>
  <Route path="/brief" element={<BriefPage/>}/>
  <Route path="/brief/editor" element={<WorkflowPage><BriefEditorPage/></WorkflowPage>}/>
  <Route path="/dashboard" element={<DashboardPage/>}/>
  <Route path="/segmentation" element={<WorkflowPage><SegmentationReportPage/></WorkflowPage>}/>
  <Route path="/settings" element={<WorkflowPage><SettingsTeamPage/></WorkflowPage>}/>
  <Route path="/clarify/:token" element={<ClarificationFormPage/>}/>
  <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes></>;
}
function WorkflowPage({children}:{children:React.ReactNode}){return <main className="workflow-page min-h-[calc(100vh-76px)] px-4 py-7 sm:px-7 sm:py-9">{children}</main>}
export function App(){return <BrowserRouter><RoutedApp/></BrowserRouter>}
