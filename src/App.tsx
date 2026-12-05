import { Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from './pages/login/LoginPage';
import WorkbenchPage from './pages/workbench/WorkbenchPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/workbench" element={<WorkbenchPage />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
