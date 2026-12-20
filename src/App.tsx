import { Routes, Route } from 'react-router-dom';
import Header from '@/components/layout/Header';
import BottomNav from '@/components/layout/BottomNav';
import Home from '@/pages/Home';
import MapPage from '@/pages/MapPage';
import AgencyDashboard from '@/pages/AgencyDashboard';
import DriverScan from '@/pages/DriverScan';
import TrackParcel from '@/pages/TrackParcel';
import Login from '@/pages/Login';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-rim-offWhite">
      <Header />
      <main className="flex-1 pb-20 md:pb-0">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/agency" element={<AgencyDashboard />} />
          <Route path="/driver" element={<DriverScan />} />
          <Route path="/track" element={<TrackParcel />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </main>
      <BottomNav />
    </div>
  );
}