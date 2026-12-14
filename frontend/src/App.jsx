import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login/index.jsx';
import Dashboard from './pages/Dashboard/index.jsx';
import SiteSakinleri from './pages/Personnel/index.jsx';
import SakinEkle from './pages/Personnel/SakinEkle.jsx';
import Doors from './pages/Doors/index.jsx';
import AccessLogs from './pages/AccessLogs/index.jsx';
import Alarms from './pages/Alarms/index.jsx';
import Settings from './pages/Settings/index.jsx';
import FaceRecognition from './pages/FaceRecognition/index.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';
import { PermissionRoute, ProtectedRoute } from './components/auth/RouteGuards.jsx';

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>

        {/* "/" → /login yönlendirmesi */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Login — Layout dışında, tam ekran */}
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route element={<PermissionRoute anyOf={['Ana Panel görüntüleme']} />}>
              <Route path="/dashboard" element={<Dashboard />} />
            </Route>
            <Route element={<PermissionRoute anyOf={['Kullanıcıları görüntüleme']} />}>
              <Route path="/site-sakinleri" element={<SiteSakinleri />} />
            </Route>
            <Route element={<PermissionRoute anyOf={['Kullanıcı ekleme', 'Kullanıcı düzenleme']} />}>
              <Route path="/sakin-ekle" element={<SakinEkle />} />
            </Route>
            <Route element={<PermissionRoute anyOf={['Kapıları görüntüleme']} />}>
              <Route path="/kapilar" element={<Doors />} />
            </Route>
            <Route element={<PermissionRoute anyOf={['Kullanıcı düzenleme', 'Rolleri yönetme']} />}>
              <Route path="/yuz-tanima" element={<FaceRecognition />} />
            </Route>
            <Route element={<PermissionRoute anyOf={['Logları görüntüleme']} />}>
              <Route path="/gecis-kayitlari" element={<AccessLogs />} />
            </Route>
            <Route element={<PermissionRoute anyOf={['Alarmları görüntüleme']} />}>
              <Route path="/alarmlar" element={<Alarms />} />
            </Route>
            <Route element={<PermissionRoute anyOf={['Rolleri yönetme', 'Sistem ayarlarını değiştirme']} />}>
              <Route path="/ayarlar" element={<Settings />} />
            </Route>
          </Route>
        </Route>

        {/* Tanımsız yollar → /login */}
        <Route path="*" element={<Navigate to="/login" replace />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
