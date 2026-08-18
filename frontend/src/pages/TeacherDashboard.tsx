import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { teacherService } from '../services/teacherService';
import TeacherSpreadsheetPage from './teacher/TeacherSpreadsheetPage';
import type { Filiere, Semestre, Module, Groupe, TeacherModule } from '../types/api';

const TeacherDashboard: React.FC = () => {
  const location = useLocation();

  const navItems = [
    { path: '/teacher', label: 'Tableau de bord', exact: true },
    { path: '/teacher/spreadsheet', label: 'Feuille de Calcul' },
    { path: '/teacher/reports', label: 'Rapports' },
  ];

  return (
    <div className="flex">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-sm rounded-lg p-6 mr-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Enseignant</h3>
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
          <Route path="/" element={<TeacherDashboardHome />} />
          <Route path="/spreadsheet" element={<TeacherSpreadsheetPage />} />
          <Route path="/reports" element={<TeacherReportsPage />} />
        </Routes>
      </div>
    </div>
  );
};

const TeacherDashboardHome: React.FC = () => {
  const { user } = useAuthStore();
  const [assignedModules, setAssignedModules] = useState<TeacherModule[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [semestres, setSemestres] = useState<Semestre[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAnnee, setSelectedAnnee] = useState<string>('2024-2025');

  useEffect(() => {
    if (user) {
      loadTeacherData();
    }
  }, [user, selectedAnnee]);

  const loadTeacherData = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const [assignmentsData, modulesData, filieresData, semestresData] = await Promise.all([
        teacherService.getMyAssignments(selectedAnnee),
        teacherService.getMyModules(selectedAnnee),
        teacherService.getFilieres(),
        teacherService.getSemestres()
      ]);

      setAssignedModules(assignmentsData);
      setModules(modulesData);
      setFilieres(filieresData);
      setSemestres(semestresData);
    } catch (err: any) {
      setError('Erreur lors du chargement des données');
      console.error('Error loading teacher data:', err);
    } finally {
      setLoading(false);
    }
  };

  const getFiliereInfo = (filiereId: number) => {
    const filiere = filieres.find(f => f.id === filiereId);
    return filiere ? { nom: filiere.nom, code: filiere.code } : { nom: 'Inconnue', code: '???' };
  };

  const getSemestreInfo = (semestreId: number) => {
    const semestre = semestres.find(s => s.id === semestreId);
    return semestre ? { nom: semestre.nom, numero: semestre.numero } : { nom: 'Inconnu', numero: 0 };
  };

  const getModuleInfo = (moduleId: number) => {
    const module = modules.find(m => m.id === moduleId);
    return module || null;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-lg text-gray-600">Chargement...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Tableau de bord - {user?.prenom} {user?.nom}
          </h2>
          <p className="text-gray-600">Mes modules assignés</p>
        </div>

        <div className="flex items-center space-x-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Année universitaire
            </label>
            <select
              className="input-field"
              value={selectedAnnee}
              onChange={(e) => setSelectedAnnee(e.target.value)}
            >
              <option value="2024-2025">2024-2025</option>
              <option value="2023-2024">2023-2024</option>
              <option value="2022-2023">2022-2023</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded-md">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-blue-50 p-6 rounded-lg">
          <h3 className="text-lg font-medium text-blue-900">Modules assignés</h3>
          <p className="text-3xl font-bold text-blue-600">{assignedModules.length}</p>
        </div>
        <div className="bg-green-50 p-6 rounded-lg">
          <h3 className="text-lg font-medium text-green-900">Séances TP totales</h3>
          <p className="text-3xl font-bold text-green-600">
            {modules.reduce((total, module) => total + module.nombre_seances_tp, 0)}
          </p>
        </div>
        <div className="bg-purple-50 p-6 rounded-lg">
          <h3 className="text-lg font-medium text-purple-900">Année en cours</h3>
          <p className="text-2xl font-bold text-purple-600">{selectedAnnee}</p>
        </div>
      </div>

      {/* Assigned Modules */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {assignedModules.map((assignment) => {
          const moduleInfo = getModuleInfo(assignment.module_id);

          if (!moduleInfo) {
            return (
              <div key={assignment.id} className="card bg-red-50">
                <div className="text-red-600">
                  <h3 className="text-lg font-semibold">Module introuvable</h3>
                  <p className="text-sm">Module ID: {assignment.module_id}</p>
                </div>
              </div>
            );
          }

          const filiereInfo = getFiliereInfo(moduleInfo.filiere_id);
          const semestreInfo = getSemestreInfo(moduleInfo.semestre_id);

          return (
            <div key={assignment.id} className="card hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-semibold text-gray-900">{moduleInfo.nom}</h3>
                <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                  {moduleInfo.code}
                </span>
              </div>

              <div className="space-y-2 text-sm text-gray-600 mb-4">
                <div><strong>Filière:</strong> {filiereInfo.code} - {filiereInfo.nom}</div>
                <div><strong>Semestre:</strong> S{semestreInfo.numero} - {semestreInfo.nom}</div>
                <div><strong>Séances TP:</strong> {moduleInfo.nombre_seances_tp}</div>
                {moduleInfo.credits && (
                  <div><strong>Crédits:</strong> {moduleInfo.credits}</div>
                )}
                {moduleInfo.coefficient && (
                  <div><strong>Coefficient:</strong> {moduleInfo.coefficient}</div>
                )}
              </div>

              {moduleInfo.objectifs && (
                <div className="text-sm text-gray-500 mb-4">
                  <strong>Objectifs:</strong> {moduleInfo.objectifs.substring(0, 100)}{moduleInfo.objectifs.length > 100 ? '...' : ''}
                </div>
              )}

              <div className="flex space-x-2">
                <button
                  onClick={() => {
                    console.log('View module details:', moduleInfo.id);
                  }}
                  className="btn-primary text-sm flex-1"
                >
                  Voir les groupes
                </button>
                <button
                  onClick={() => {
                    console.log('Manage sessions:', moduleInfo.id);
                  }}
                  className="btn-secondary text-sm flex-1"
                >
                  Gérer TP
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {assignedModules.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 text-lg mb-4">
            Aucun module assigné pour l'année {selectedAnnee}
          </div>
          <p className="text-gray-400">
            Contactez l'administrateur pour obtenir des assignations de modules.
          </p>
        </div>
      )}
    </div>
  );
};


const TeacherReportsPage: React.FC = () => (
  <div className="card">
    <h2 className="text-2xl font-bold text-gray-900 mb-4">Rapports et exports</h2>
    <p className="text-gray-600">Interface pour générer des rapports à implémenter...</p>
  </div>
);

export default TeacherDashboard;