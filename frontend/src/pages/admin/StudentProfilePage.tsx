import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import type { Etudiant, Presence, Note, Module, Groupe, Filiere, Semestre } from '../../types/api';

interface StudentProfile {
  etudiant: Etudiant;
  groupe: Groupe;
  filiere: Filiere;
  semestre: Semestre;
  presences: (Presence & { module: Module })[];
  notes: (Note & { module: Module })[];
  statistics: {
    total_seances: number;
    seances_presentes: number;
    seances_absentes: number;
    seances_justifiees: number;
    taux_presence: number;
    moyenne_generale: number;
    modules_count: number;
  };
}

const StudentProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'info' | 'presences' | 'notes'>('info');

  useEffect(() => {
    if (id) {
      loadStudentProfile(parseInt(id));
    }
  }, [id]);

  const loadStudentProfile = async (studentId: number) => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminService.getStudentProfile(studentId);
      setProfile(data);
    } catch (error) {
      console.error('Error loading student profile:', error);
      setError('Erreur lors du chargement du profil étudiant');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  const getPresenceStatus = (presence: Presence) => {
    if (presence.present) return 'Présent';
    if (presence.absence_justifiee) return 'Absent Justifié';
    return 'Absent';
  };

  const getPresenceColor = (presence: Presence) => {
    if (presence.present) return 'text-green-600 bg-green-50';
    if (presence.absence_justifiee) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  if (loading) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <div className="text-lg text-gray-600">Chargement du profil...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <div className="text-red-600 mb-4">{error}</div>
          <button
            onClick={() => navigate('/admin/etudiants')}
            className="btn-secondary"
          >
            Retour à la liste
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <div className="text-gray-600 mb-4">Étudiant non trouvé</div>
          <button
            onClick={() => navigate('/admin/etudiants')}
            className="btn-secondary"
          >
            Retour à la liste
          </button>
        </div>
      </div>
    );
  }

  const { etudiant, groupe, filiere, semestre, presences, notes, statistics } = profile;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Profil Étudiant : {etudiant.prenom} {etudiant.nom}
          </h1>
          <p className="text-gray-600">
            {filiere.nom} - {semestre.nom} - {groupe.nom}
          </p>
        </div>
        <button
          onClick={() => navigate(-1)}
          className="btn-secondary"
        >
          ← Retour
        </button>
      </div>

      {/* Student Info Card */}
      <div className="card">
        <div className="flex items-start space-x-6">
          {/* Photo placeholder */}
          <div className="w-32 h-32 bg-gray-200 rounded-lg flex items-center justify-center">
            {etudiant.photo_url ? (
              <img
                src={etudiant.photo_url}
                alt={`${etudiant.prenom} ${etudiant.nom}`}
                className="w-32 h-32 rounded-lg object-cover"
              />
            ) : (
              <div className="text-4xl text-gray-400">
                {etudiant.prenom[0]}{etudiant.nom[0]}
              </div>
            )}
          </div>

          {/* Basic Info */}
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              {etudiant.prenom} {etudiant.nom}
            </h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium text-gray-600">N° Apogée:</span>
                <span className="ml-2">{etudiant.numero_apogee}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600">Statut:</span>
                <span className="ml-2">{etudiant.statut_etudiant || 'Actif'}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600">Email:</span>
                <span className="ml-2">{etudiant.email || 'Non renseigné'}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600">Téléphone:</span>
                <span className="ml-2">{etudiant.telephone || 'Non renseigné'}</span>
              </div>
              <div>
                <span className="font-medium text-gray-600">Date de naissance:</span>
                <span className="ml-2">
                  {etudiant.date_naissance ? formatDate(etudiant.date_naissance) : 'Non renseigné'}
                </span>
              </div>
              <div>
                <span className="font-medium text-gray-600">Contact d'urgence:</span>
                <span className="ml-2">{etudiant.contact_urgence || 'Non renseigné'}</span>
              </div>
            </div>
            {etudiant.adresse && (
              <div className="mt-4">
                <span className="font-medium text-gray-600">Adresse:</span>
                <span className="ml-2">{etudiant.adresse}</span>
              </div>
            )}
          </div>

          {/* Statistics */}
          <div className="w-64 bg-gray-50 p-4 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-3">Statistiques</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Taux de présence:</span>
                <span className="font-medium text-green-600">
                  {statistics.taux_presence.toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span>Moyenne générale:</span>
                <span className="font-medium text-blue-600">
                  {statistics.moyenne_generale.toFixed(2)}/20
                </span>
              </div>
              <div className="flex justify-between">
                <span>Total séances:</span>
                <span>{statistics.total_seances}</span>
              </div>
              <div className="flex justify-between">
                <span>Présences:</span>
                <span className="text-green-600">{statistics.seances_presentes}</span>
              </div>
              <div className="flex justify-between">
                <span>Absences:</span>
                <span className="text-red-600">{statistics.seances_absentes}</span>
              </div>
              <div className="flex justify-between">
                <span>Justifiées:</span>
                <span className="text-yellow-600">{statistics.seances_justifiees}</span>
              </div>
              <div className="flex justify-between">
                <span>Modules:</span>
                <span>{statistics.modules_count}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="card">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('info')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'info'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Informations personnelles
            </button>
            <button
              onClick={() => setActiveTab('presences')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'presences'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Historique des présences ({presences.length})
            </button>
            <button
              onClick={() => setActiveTab('notes')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'notes'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Historique des notes ({notes.length})
            </button>
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'info' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">Informations académiques</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900">Filière</h4>
                    <p className="text-gray-600">{filiere.nom}</p>
                    <p className="text-sm text-gray-500">{filiere.description}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900">Semestre</h4>
                    <p className="text-gray-600">{semestre.nom}</p>
                    <p className="text-sm text-gray-500">Semestre {semestre.numero}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900">Groupe</h4>
                    <p className="text-gray-600">{groupe.nom}</p>
                    <p className="text-sm text-gray-500">Année: {groupe.annee_universitaire}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium text-gray-900">Inscription</h4>
                    <p className="text-gray-600">Créé le {formatDate(etudiant.created_at)}</p>
                    {etudiant.updated_at && (
                      <p className="text-sm text-gray-500">
                        Mis à jour le {formatDate(etudiant.updated_at)}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {etudiant.remarques && (
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Remarques</h3>
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <p className="text-gray-700">{etudiant.remarques}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'presences' && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Historique des présences
              </h3>
              {presences.length === 0 ? (
                <p className="text-gray-500">Aucune donnée de présence trouvée.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Module
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Séance
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Date
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Statut
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Motif
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {presences.map((presence) => (
                        <tr key={presence.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {presence.module.nom}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            TP {presence.numero_seance}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatDate(presence.date_seance)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPresenceColor(presence)}`}>
                              {getPresenceStatus(presence)}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {presence.motif_absence || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'notes' && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Historique des notes
              </h3>
              {notes.length === 0 ? (
                <p className="text-gray-500">Aucune note trouvée.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Module
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Type d'évaluation
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Note
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Coefficient
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Date
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {notes.map((note) => (
                        <tr key={note.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {note.module.nom}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {note.type_evaluation}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            <span className={`font-medium ${
                              note.note >= 10 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {note.note}/20
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {note.coefficient}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {formatDate(note.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentProfilePage;