import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.tsx';
import { InboxPage } from './pages/InboxPage.tsx';
import { LeadDetailPage } from './pages/LeadDetailPage.tsx';
import { RequestPage } from './pages/RequestPage.tsx';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<InboxPage />} />
        <Route path="/request" element={<RequestPage />} />
        <Route path="/leads/:id" element={<LeadDetailPage />} />
      </Route>
    </Routes>
  );
}
