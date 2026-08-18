import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import type { Etudiant, Groupe, Filiere, Semestre } from '../../types/api';

interface EtudiantWithGroup extends Etudiant {
  groupe: Groupe & {
    semestre: Semestre & {
      filiere: Filiere;
    };
  };
}

const EtudiantsPage: React.FC = () => {
  const [etudiants, setEtudiants] = useState<EtudiantWithGroup[]>([]);
  const [groupes, setGroupes] = useState<Groupe[]>([]);
  const [selectedGroupe, setSelectedGroupe] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadGroupes();
  }, []);

  useEffect(() => {
    loadEtudiants();
  }, [selectedGroupe]);

  const loadGroupes = async () => {
    try {
      const groupesData = await adminService.getGroupes();
      setGroupes(groupesData);
    } catch (error) {
      console.error('Error loading groups:', error);
      setError('Erreur lors du chargement des groupes');
    }
  };

  const loadEtudiants = async () => {
    try {
      setLoading(true);
      setError(null);
      const etudiantsData = await adminService.getEtudiants(selectedGroupe || undefined);
      setEtudiants(etudiantsData);
    } catch (error) {
      console.error('Error loading students:', error);
      setError('Erreur lors du chargement des étudiants');
    } finally {
      setLoading(false);
    }
  };

  const filteredEtudiants = etudiants.filter(etudiant =>
    etudiant.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
    etudiant.prenom.toLowerCase().includes(searchTerm.toLowerCase()) ||
    etudiant.numero_apogee.includes(searchTerm)
  );

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Gestion des Étudiants</h1>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Filtrer par groupe
            </label>
            <select
              className="input-field"
              value={selectedGroupe || ''}
              onChange={(e) => setSelectedGroupe(e.target.value ? parseInt(e.target.value) : null)}
            >
              <option value="">Tous les groupes</option>
              {groupes.map((groupe) => (
                <option key={groupe.id} value={groupe.id}>
                  {groupe.nom} - {groupe.annee_universitaire}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Rechercher un étudiant
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="Nom, prénom ou numéro d'apogée..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Students List */}
      <div className="card">
        {loading ? (
          <div className="text-center py-8">
            <div className="text-gray-600">Chargement des étudiants...</div>
          </div>
        ) : filteredEtudiants.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-gray-600">
              {searchTerm ? 'Aucun étudiant trouvé pour cette recherche.' : 'Aucun étudiant trouvé.'}
            </div>
          </div>
        ) : (
          <>
            <div className="mb-4 text-sm text-gray-600">
              {filteredEtudiants.length} étudiant(s) trouvé(s)
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Étudiant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      N° Apogée
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Groupe
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Filière
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Inscription
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredEtudiants.map((etudiant) => (
                    <tr key={etudiant.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                            {etudiant.photo_url ? (
                              <img
                                src={etudiant.photo_url}
                                alt={`${etudiant.prenom} ${etudiant.nom}`}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <span className="text-gray-400 font-medium">
                                {etudiant.prenom[0]}{etudiant.nom[0]}
                              </span>
                            )}
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              <Link
                                to={`/admin/etudiant/${etudiant.id}`}
                                className="text-primary-600 hover:text-primary-800 hover:underline"
                              >
                                {etudiant.prenom} {etudiant.nom}
                              </Link>
                            </div>
                            <div className="text-sm text-gray-500">
                              {etudiant.statut_etudiant || 'Actif'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {etudiant.numero_apogee}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {etudiant.groupe?.nom || 'Non assigné'}
                        <div className="text-xs text-gray-500">
                          {etudiant.groupe?.annee_universitaire}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {etudiant.groupe?.semestre?.filiere?.nom || 'Non définie'}
                        <div className="text-xs text-gray-500">
                          {etudiant.groupe?.semestre?.nom}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div>{etudiant.email || 'Non renseigné'}</div>
                        <div>{etudiant.telephone || 'Non renseigné'}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(etudiant.created_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <Link
                            to={`/admin/etudiant/${etudiant.id}`}
                            className="text-primary-600 hover:text-primary-900"
                          >
                            Voir le profil
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default EtudiantsPage;