import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthGuard } from './components/layouts/AuthGuard';
import { RoleGuard } from './components/layouts/RoleGuard';
import { MainLayout } from './components/layouts/MainLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { AdultosMayoresPage } from './pages/adultos-mayores/AdultosMayoresPage';
import { AreasAtencionPage } from './pages/administracion/AreasAtencionPage';
import { ProfesionalesPage } from './pages/administracion/ProfesionalesPage';
import { SeguimientoPage } from './pages/seguimiento/SeguimientoPage';
import { ValoracionesPage } from './pages/valoraciones/ValoracionesPage';
import { AuditoriaPage } from './pages/auditoria/AuditoriaPage';
import { CentrosVidaPage } from './pages/administracion/CentrosVidaPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Ruta pública */}
        <Route path="/login" element={<LoginPage />} />

        {/* Rutas Privadas protegidas con AuthGuard + MainLayout + RoleGuard por URL */}
        <Route element={<AuthGuard />}>
          <Route element={<MainLayout />}>
            {/* Acceso general autenticado */}
            <Route
              element={
                <RoleGuard
                  allowedRoles={[
                    'SUPER_ADMIN',
                    'ADMIN_CENTRO',
                    'COORDINADOR',
                    'PROFESIONAL',
                    'AUXILIAR',
                    'AUDITOR',
                  ]}
                />
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/adultos-mayores" element={<AdultosMayoresPage />} />
            </Route>

            {/* Módulos Clínicos y de Seguimiento */}
            <Route
              element={
                <RoleGuard
                  allowedRoles={['SUPER_ADMIN', 'ADMIN_CENTRO', 'COORDINADOR', 'PROFESIONAL']}
                />
              }
            >
              <Route path="/valoraciones" element={<ValoracionesPage />} />
              <Route path="/seguimiento" element={<SeguimientoPage />} />
            </Route>

            {/* Módulos Administrativos del Centro y Sedes */}
            <Route element={<RoleGuard allowedRoles={['SUPER_ADMIN', 'ADMIN_CENTRO']} />}>
              <Route path="/profesionales" element={<ProfesionalesPage />} />
              <Route path="/areas-atencion" element={<AreasAtencionPage />} />
              <Route path="/centros-vida" element={<CentrosVidaPage />} />
            </Route>

            {/* Auditoría Inmutable */}
            <Route
              element={
                <RoleGuard
                  allowedRoles={['SUPER_ADMIN', 'ADMIN_CENTRO', 'COORDINADOR', 'AUDITOR']}
                />
              }
            >
              <Route path="/auditoria" element={<AuditoriaPage />} />
            </Route>
          </Route>
        </Route>

        {/* Redirecciones */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
