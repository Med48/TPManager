import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import type { Module, Filiere, User, TeacherModule } from '../../types/api';

const TeacherModulesPage: React.FC = () => {
  const [modules, setModules] = useState<Module[]>([]);
  const [teachers, setTeachers] = useState<User[]>([]);
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [teacherModules, setTeacherModules] = useState<TeacherModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [error, setError] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState<number>(0);
  const [selectedModule, setSelectedModule] = useState<number>(0);
  const [anneeUniversitaire, setAnneeUniversitaire] = useState<string>('2024-2025');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [modulesData, teachersData, filieresData, assignmentsData] = await Promise.all([
        adminService.getModules(),
        adminService.getTeachers(),
        adminService.getFilieres(),
        adminService.getTeacherModuleAssignments()
      ]);
      setModules(modulesData);
      setTeachers(teachersData);
      setFilieres(filieresData);
      setTeacherModules(assignmentsData);
    } catch (err: any) {
      setError('Erreur lors du chargement des données');
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedTeacher || !selectedModule) {
      setError('Veuillez sélectionner un enseignant et un module');
      return;
    }

    try {
      const assignment = await adminService.assignTeacherToModule({
        user_id: selectedTeacher,
        module_id: selectedModule,
        annee_universitaire: anneeUniversitaire
      });
      setTeacherModules([...teacherModules, assignment]);
      resetAssignForm();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Erreur lors de l\'assignation');
    }
  };

  const handleUnassignTeacher = async (assignmentId: number) => {
    if (!confirm('Êtes-vous sûr de vouloir retirer cette assignation ?')) {
      return;
    }

    try {
      await adminService.unassignTeacherFromModule(assignmentId);
      setTeacherModules(teacherModules.filter(tm => tm.id !== assignmentId));
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Erreur lors de la suppression');
    }
  };

  const resetAssignForm = () => {
    setSelectedTeacher(0);
    setSelectedModule(0);
    setAnneeUniversitaire('2024-2025');
    setShowAssignForm(false);
    setError('');
  };

  const getTeacherName = (userId: number) => {
    const teacher = teachers.find(t => t.id === userId);
    return teacher ? `${teacher.prenom} ${teacher.nom}` : 'Inconnu';
  };

  const getModuleInfo = (moduleId: number) => {
    const module = modules.find(m => m.id === moduleId);
    if (!module) return { nom: 'Inconnu', code: '???' };

    const filiere = filieres.find(f => f.id === module.filiere_id);
    return {
      nom: module.nom,
      code: module.code,
      filiereCode: filiere?.code || '???'
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-600">Chargement...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Assignation Enseignants-Modules</h1>
        <button
          onClick={() => setShowAssignForm(true)}
          className="btn-primary"
        >
          + Nouvelle Assignation
        </button>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded-md">
          {error}
        </div>
      )}

      {/* Assignment Form Modal */}
      {showAssignForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-xl font-bold mb-4">Assigner un Enseignant</h2>

              <form onSubmit={handleAssignTeacher} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Enseignant *
                  </label>
                  <select
                    required
                    className="input-field mt-1"
                    value={selectedTeacher}
                    onChange={(e) => setSelectedTeacher(parseInt(e.target.value))}
                  >
                    <option value={0}>Sélectionner un enseignant...</option>
                    {teachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.prenom} {teacher.nom}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Module *
                  </label>
                  <select
                    required
                    className="input-field mt-1"
                    value={selectedModule}
                    onChange={(e) => setSelectedModule(parseInt(e.target.value))}
                  >
                    <option value={0}>Sélectionner un module...</option>
                    {modules.map((module) => {
                      const filiere = filieres.find(f => f.id === module.filiere_id);
                      return (
                        <option key={module.id} value={module.id}>
                          {filiere?.code} - {module.code} - {module.nom}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Année Universitaire *
                  </label>
                  <input
                    type="text"
                    required
                    className="input-field mt-1"
                    value={anneeUniversitaire}
                    onChange={(e) => setAnneeUniversitaire(e.target.value)}
                    placeholder="ex: 2024-2025"
                    pattern="\d{4}-\d{4}"
                    title="Format: YYYY-YYYY (ex: 2024-2025)"
                  />
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    type="submit"
                    className="btn-primary flex-1"
                    disabled={!selectedTeacher || !selectedModule}
                  >
                    Assigner
                  </button>
                  <button
                    type="button"
                    onClick={resetAssignForm}
                    className="btn-secondary flex-1"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Assignments List */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {teacherModules.map((assignment) => {
          const moduleInfo = getModuleInfo(assignment.module_id);
          const teacherName = getTeacherName(assignment.user_id);

          return (
            <div key={assignment.id} className="card">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-semibold text-gray-900">{teacherName}</h3>
                <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                  {assignment.annee_universitaire}
                </span>
              </div>

              <div className="space-y-2 text-sm text-gray-600 mb-4">
                <div><strong>Module:</strong> {moduleInfo.code} - {moduleInfo.nom}</div>
                <div><strong>Filière:</strong> {moduleInfo.filiereCode}</div>
              </div>

              <button
                onClick={() => handleUnassignTeacher(assignment.id)}
                className="btn-danger text-sm w-full"
              >
                Retirer l'assignation
              </button>
            </div>
          );
        })}
      </div>

      {teacherModules.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 text-lg mb-4">
            Aucune assignation trouvée
          </div>
          <button
            onClick={() => setShowAssignForm(true)}
            className="btn-primary"
          >
            Créer la première assignation
          </button>
        </div>
      )}
    </div>
  );
};

export default TeacherModulesPage;