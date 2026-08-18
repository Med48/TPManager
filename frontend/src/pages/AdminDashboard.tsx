import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { adminService } from '../services/adminService';
import FilieresPage from './admin/FilieresPage';
import SemestresPage from './admin/SemestresPage';
import ModulesPage from './admin/ModulesPage';
import TeacherModulesPage from './admin/TeacherModulesPage';
import GroupesPage from './admin/GroupesPage';
import UsersPage from './admin/UsersPage';
import AdminSpreadsheetPage from './admin/AdminSpreadsheetPage';
import StudentProfilePage from './admin/StudentProfilePage';
import EtudiantsPage from './admin/EtudiantsPage';

const AdminDashboard: React.FC = () => {
  const location = useLocation();

  const navItems = [
    { path: '/admin', label: 'Tableau de bord', exact: true },
    { path: '/admin/spreadsheet', label: 'Feuille de Calcul' },
    { path: '/admin/filieres', label: 'Filières' },
    { path: '/admin/semestres', label: 'Semestres' },
    { path: '/admin/modules', label: 'Modules' },
    { path: '/admin/teacher-modules', label: 'Assignations Enseignants' },
    { path: '/admin/groupes', label: 'Groupes' },
    { path: '/admin/etudiants', label: 'Étudiants' },
    { path: '/admin/users', label: 'Utilisateurs' },
  ];

  return (
    <div className="flex">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-sm rounded-lg p-6 mr-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Administration</h3>
        <nav className="space-y-2">
          {navItems.map((item) => {
            const isActive = item.exact
              ? location.pathname === item.path
              : location.pathname.startsWith(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Main content */}
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<AdminDashboardHome />} />
          <Route path="/spreadsheet" element={<AdminSpreadsheetPage />} />
          <Route path="/filieres" element={<FilieresPage />} />
          <Route path="/semestres" element={<SemestresPage />} />
          <Route path="/modules" element={<ModulesPage />} />
          <Route path="/teacher-modules" element={<TeacherModulesPage />} />
          <Route path="/groupes" element={<GroupesPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/etudiant/:id" element={<StudentProfilePage />} />
        </Routes>
      </div>
    </div>
  );
};

const AdminDashboardHome: React.FC = () => {
  const [stats, setStats] = useState({ users_count: 0, filieres_count: 0, modules_count: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const data = await adminService.getDashboardStats();
      setStats(data.stats);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <div className="text-lg text-gray-600">Chargement...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Tableau de bord administrateur</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-primary-50 p-6 rounded-lg">
          <h3 className="text-lg font-medium text-primary-900">Utilisateurs</h3>
          <p className="text-3xl font-bold text-primary-600">{stats.users_count}</p>
        </div>
        <div className="bg-green-50 p-6 rounded-lg">
          <h3 className="text-lg font-medium text-green-900">Filières</h3>
          <p className="text-3xl font-bold text-green-600">{stats.filieres_count}</p>
        </div>
        <div className="bg-blue-50 p-6 rounded-lg">
          <h3 className="text-lg font-medium text-blue-900">Modules</h3>
          <p className="text-3xl font-bold text-blue-600">{stats.modules_count}</p>
        </div>
      </div>
    </div>
  );
};





export default AdminDashboard;