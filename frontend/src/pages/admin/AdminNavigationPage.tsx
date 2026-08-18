import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import type { Filiere, Semestre, Module, Groupe, Etudiant, Presence, Note } from '../../types/api';

const AdminNavigationPage: React.FC = () => {
  // Navigation state
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [semestres, setSemestres] = useState<Semestre[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [groupes, setGroupes] = useState<Groupe[]>([]);
  const [students, setStudents] = useState<Etudiant[]>([]);

  // Selection state
  const [selectedFiliere, setSelectedFiliere] = useState<number | null>(null);
  const [selectedSemestre, setSelectedSemestre] = useState<number | null>(null);
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [selectedGroupe, setSelectedGroupe] = useState<Groupe | null>(null);

  // Management state
  const [activeTab, setActiveTab] = useState<'presences' | 'notes' | 'statistics'>('presences');

  // Data state
  const [presences, setPresences] = useState<Presence[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [statistics, setStatistics] = useState<{
    students_count: number;
    seances_count: number;
    notes_count: number;
    attendance_rate: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadFilieres();
  }, []);

  useEffect(() => {
    if (selectedFiliere) {
      loadSemestres();
    } else {
      setSemestres([]);
      setSelectedSemestre(null);
    }
  }, [selectedFiliere]);

  useEffect(() => {
    if (selectedSemestre) {
      loadModules();
    } else {
      setModules([]);
      setSelectedModule(null);
    }
  }, [selectedSemestre]);

  useEffect(() => {
    if (selectedModule) {
      loadGroupes();
    } else {
      setGroupes([]);
      setSelectedGroupe(null);
    }
  }, [selectedModule]);

  useEffect(() => {
    if (selectedGroupe && selectedModule) {
      loadStudents();
      if (activeTab === 'presences') {
        loadPresences();
      } else if (activeTab === 'notes') {
        loadNotes();
      } else if (activeTab === 'statistics') {
        loadStatistics();
      }
    } else {
      setStudents([]);
      setPresences([]);
      setNotes([]);
      setStatistics(null);
    }
  }, [selectedGroupe, selectedModule, activeTab]);

  const loadFilieres = async () => {
    try {
      const data = await adminService.getFilieresForNavigation();
      setFilieres(data);
    } catch (error) {
      console.error('Error loading filieres:', error);
      setError('Erreur lors du chargement des filières');
    }
  };

  const loadSemestres = async () => {
    if (!selectedFiliere) return;
    try {
      const data = await adminService.getSemestresByFiliereForNavigation(selectedFiliere);
      setSemestres(data);
    } catch (error) {
      console.error('Error loading semestres:', error);
      setError('Erreur lors du chargement des semestres');
    }
  };

  const loadModules = async () => {
    if (!selectedSemestre) return;
    try {
      const data = await adminService.getModulesBySemestreForNavigation(selectedSemestre);
      setModules(data);
    } catch (error) {
      console.error('Error loading modules:', error);
      setError('Erreur lors du chargement des modules');
    }
  };

  const loadGroupes = async () => {
    if (!selectedModule) return;
    try {
      const data = await adminService.getGroupesByModuleForNavigation(selectedModule.id);
      setGroupes(data);
    } catch (error) {
      console.error('Error loading groupes:', error);
      setError('Erreur lors du chargement des groupes');
    }
  };

  const loadStudents = async () => {
    if (!selectedGroupe) return;
    try {
      setLoading(true);
      const data = await adminService.getEtudiants(selectedGroupe.id);
      setStudents(data.sort((a, b) => a.nom.localeCompare(b.nom)));
    } catch (error) {
      console.error('Error loading students:', error);
      setError('Erreur lors du chargement des étudiants');
    } finally {
      setLoading(false);
    }
  };

  const loadPresences = async () => {
    if (!selectedGroupe || !selectedModule) return;
    try {
      setLoading(true);
      const data = await adminService.getPresencesByModuleAndGroup(selectedModule.id, selectedGroupe.id);
      setPresences(data);
    } catch (error) {
      console.error('Error loading presences:', error);
      setError('Erreur lors du chargement des présences');
    } finally {
      setLoading(false);
    }
  };

  const loadNotes = async () => {
    if (!selectedGroupe || !selectedModule) return;
    try {
      setLoading(true);
      const data = await adminService.getNotesByModuleAndGroup(selectedModule.id, selectedGroupe.id);
      setNotes(data);
    } catch (error) {
      console.error('Error loading notes:', error);
      setError('Erreur lors du chargement des notes');
    } finally {
      setLoading(false);
    }
  };

  const loadStatistics = async () => {
    if (!selectedGroupe || !selectedModule) return;
    try {
      setLoading(true);
      const data = await adminService.getModuleGroupStatistics(selectedModule.id, selectedGroupe.id);
      setStatistics(data);
    } catch (error) {
      console.error('Error loading statistics:', error);
      setError('Erreur lors du chargement des statistiques');
    } finally {
      setLoading(false);
    }
  };

  const resetSelection = () => {
    setSelectedFiliere(null);
    setSelectedSemestre(null);
    setSelectedModule(null);
    setSelectedGroupe(null);
    setStudents([]);
    setPresences([]);
    setNotes([]);
    setStatistics(null);
    setError('');
  };

  const getStudentName = (etudiantId: number) => {
    const student = students.find(s => s.id === etudiantId);
    return student ? `${student.prenom} ${student.nom}` : 'Étudiant inconnu';
  };

  const getStudentNumber = (etudiantId: number) => {
    const student = students.find(s => s.id === etudiantId);
    return student ? student.numero_apogee : '';
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Navigation Admin - Présences et Notes</h1>
        <button
          onClick={resetSelection}
          className="btn-secondary text-sm"
        >
          Réinitialiser
        </button>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded-md">
          {error}
        </div>
      )}

      {/* Navigation Breadcrumb */}
      <div className="bg-white p-4 rounded-lg shadow-sm mb-6">
        <div className="flex items-center space-x-2 text-sm text-gray-600 mb-4">
          <span>Navigation :</span>
          {selectedFiliere && (
            <>
              <span className="font-medium text-blue-600">
                {filieres.find(f => f.id === selectedFiliere)?.nom}
              </span>
              <span>→</span>
            </>
          )}
          {selectedSemestre && (
            <>
              <span className="font-medium text-blue-600">
                {semestres.find(s => s.id === selectedSemestre)?.nom}
              </span>
              <span>→</span>
            </>
          )}
          {selectedModule && (
            <>
              <span className="font-medium text-blue-600">
                {selectedModule.nom}
              </span>
              <span>→</span>
            </>
          )}
          {selectedGroupe && (
            <span className="font-medium text-blue-600">
              {selectedGroupe.nom}
            </span>
          )}
        </div>

        {/* Selection dropdowns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Filière Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Filière
            </label>
            <select
              className="input-field"
              value={selectedFiliere || ''}
              onChange={(e) => setSelectedFiliere(e.target.value ? parseInt(e.target.value) : null)}
            >
              <option value="">Sélectionner une filière...</option>
              {filieres.map((filiere) => (
                <option key={filiere.id} value={filiere.id}>
                  {filiere.code} - {filiere.nom}
                </option>
              ))}
            </select>
          </div>

          {/* Semestre Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Semestre
            </label>
            <select
              className="input-field"
              value={selectedSemestre || ''}
              onChange={(e) => setSelectedSemestre(e.target.value ? parseInt(e.target.value) : null)}
              disabled={!selectedFiliere}
            >
              <option value="">Sélectionner un semestre...</option>
              {semestres.map((semestre) => (
                <option key={semestre.id} value={semestre.id}>
                  {semestre.nom}
                </option>
              ))}
            </select>
          </div>

          {/* Module Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Module
            </label>
            <select
              className="input-field"
              value={selectedModule?.id || ''}
              onChange={(e) => {
                const moduleId = e.target.value ? parseInt(e.target.value) : null;
                const module = modules.find(m => m.id === moduleId) || null;
                setSelectedModule(module);
              }}
              disabled={!selectedSemestre}
            >
              <option value="">Sélectionner un module...</option>
              {modules.map((module) => (
                <option key={module.id} value={module.id}>
                  {module.code} - {module.nom}
                </option>
              ))}
            </select>
          </div>

          {/* Groupe Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Groupe
            </label>
            <select
              className="input-field"
              value={selectedGroupe?.id || ''}
              onChange={(e) => {
                const groupeId = e.target.value ? parseInt(e.target.value) : null;
                const groupe = groupes.find(g => g.id === groupeId) || null;
                setSelectedGroupe(groupe);
              }}
              disabled={!selectedModule}
            >
              <option value="">Sélectionner un groupe...</option>
              {groupes.map((groupe) => (
                <option key={groupe.id} value={groupe.id}>
                  {groupe.nom}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Management Interface */}
      {selectedGroupe && selectedModule && (
        <div className="bg-white rounded-lg shadow-sm">
          {/* Tabs */}
          <div className="border-b border-gray-200 p-4">
            <div className="flex space-x-8">
              <button
                onClick={() => setActiveTab('presences')}
                className={`py-2 px-4 text-sm font-medium border-b-2 ${
                  activeTab === 'presences'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Présences
              </button>
              <button
                onClick={() => setActiveTab('notes')}
                className={`py-2 px-4 text-sm font-medium border-b-2 ${
                  activeTab === 'notes'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Notes
              </button>
              <button
                onClick={() => setActiveTab('statistics')}
                className={`py-2 px-4 text-sm font-medium border-b-2 ${
                  activeTab === 'statistics'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Statistiques
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-4">
            {loading && (
              <div className="flex justify-center py-8">
                <div className="text-gray-500">Chargement...</div>
              </div>
            )}

            {!loading && activeTab === 'statistics' && statistics && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-blue-50 rounded-lg p-6">
                  <div className="text-2xl font-bold text-blue-900">{statistics.students_count}</div>
                  <div className="text-sm text-blue-600">Étudiants</div>
                </div>
                <div className="bg-green-50 rounded-lg p-6">
                  <div className="text-2xl font-bold text-green-900">{statistics.seances_count}</div>
                  <div className="text-sm text-green-600">Séances</div>
                </div>
                <div className="bg-purple-50 rounded-lg p-6">
                  <div className="text-2xl font-bold text-purple-900">{statistics.notes_count}</div>
                  <div className="text-sm text-purple-600">Notes</div>
                </div>
                <div className="bg-yellow-50 rounded-lg p-6">
                  <div className="text-2xl font-bold text-yellow-900">{statistics.attendance_rate}%</div>
                  <div className="text-sm text-yellow-600">Taux de présence</div>
                </div>
              </div>
            )}

            {!loading && activeTab === 'presences' && (
              <div className="overflow-x-auto">
                {presences.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    Aucune présence enregistrée pour ce module et groupe
                  </div>
                ) : (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Étudiant
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                          Séance
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                          Date
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                          Présent
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                          Retard
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Motif
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {presences.map((presence) => (
                        <tr key={`${presence.etudiant_id}-${presence.numero_seance}`} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {getStudentName(presence.etudiant_id)}
                              </div>
                              <div className="text-sm text-gray-500">
                                {getStudentNumber(presence.etudiant_id)}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                            {presence.numero_seance}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                            {new Date(presence.date_seance).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              presence.present
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {presence.present ? 'Présent' : 'Absent'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center">
                            {presence.retard && (
                              <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                {presence.retard_minutes} min
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {presence.motif_absence || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {!loading && activeTab === 'notes' && (
              <div className="overflow-x-auto">
                {notes.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    Aucune note enregistrée pour ce module et groupe
                  </div>
                ) : (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Étudiant
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                          Séance
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                          Note
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                          Type
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                          Date
                        </th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                          Validée
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Commentaires
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {notes.map((note, index) => (
                        <tr key={`${note.etudiant_id}-${note.numero_seance}-${index}`} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {getStudentName(note.etudiant_id)}
                              </div>
                              <div className="text-sm text-gray-500">
                                {getStudentNumber(note.etudiant_id)}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                            {note.numero_seance}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center">
                            <span className={`text-sm font-medium ${
                              note.note >= note.note_sur * 0.5 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {note.note}/{note.note_sur}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center">
                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                              {note.type_note.toUpperCase()}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                            {new Date(note.date_evaluation).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-center">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              note.is_validated
                                ? 'bg-green-100 text-green-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {note.is_validated ? 'Validée' : 'En attente'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">
                            {note.commentaires || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* No Selection State */}
      {!selectedGroupe && (
        <div className="text-center py-12">
          <div className="text-gray-500 text-lg mb-4">
            Sélectionnez une filière, un semestre, un module et un groupe pour visualiser les données
          </div>
          <div className="text-sm text-gray-400">
            Utilisez les menus déroulants ci-dessus pour naviguer
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminNavigationPage;