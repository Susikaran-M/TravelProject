import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AuthModal from './components/AuthModal';
import Navbar from './components/Navbar';
import { AuthProvider } from './context/AuthContext';
import { TripProvider } from './context/TripContext';
import PlannerPage from './pages/PlannerPage';
import SavedTripsPage from './pages/SavedTripsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TripProvider>
          <div className="min-h-screen flex flex-col bg-canvas">
            <Navbar />
            <Routes>
              <Route path="/" element={<PlannerPage />} />
              <Route path="/trips" element={<SavedTripsPage />} />
            </Routes>
            <AuthModal />
          </div>
        </TripProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
