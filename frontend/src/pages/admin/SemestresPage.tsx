import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import type { Semestre, SemestreCreate, SemestreUpdate, Filiere } from '../../types/api';

const SemestresPage: React.FC = () => {
  const [semestres, setSemestres] = useState<Semestre[]>([]);
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingSemestre, setEditingSemestre] = useState<Semestre | null>(null);
  const [error, setError] = useState('');
  const [selectedFiliereFilter, setSelectedFiliereFilter] = useState<number | ''>('');

  // Form state
  const [formData, setFormData] = useState<SemestreCreate>({
    nom: '',
    numero: 1,
    filiere_id: 0,
    credits_total: undefined,
    duree_semaines: undefined
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadSemestres();
  }, [selectedFiliereFilter]);

  const loadData = async () => {
    try {
      setLoading(true);
      // Load both filieres and semestres
      const [filieresData, semestresData] = await Promise.all([
        adminService.getFilieres(),
        adminService.getSemestres()
      ]);
      setFilieres(filieresData);
      setSemestres(semestresData);
    } catch (err: any) {
      setError('Erreur lors du chargement des données');
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadSemestres = async () => {
    try {
      const filiereId = selectedFiliereFilter || undefined;
      const data = await adminService.getSemestres(filiereId);
      setSemestres(data);
    } catch (err: any) {
      setError('Erreur lors du chargement des semestres');
      console.error('Error loading semestres:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (editingSemestre) {
        // Update existing semestre
        const updated = await adminService.updateSemestre(editingSemestre.id, formData);
        setSemestres(semestres.map(s => s.id === editingSemestre.id ? updated : s));
      } else {
        // Create new semestre
        const newSemestre = await adminService.createSemestre(formData);
        setSemestres([...semestres, newSemestre]);
      }

      resetForm();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Erreur lors de la sauvegarde');
    }
  };

  const handleEdit = (semestre: Semestre) => {
    setEditingSemestre(semestre);
    setFormData({
      nom: semestre.nom,
      numero: semestre.numero,
      filiere_id: semestre.filiere_id,
      credits_total: semestre.credits_total,
      duree_semaines: semestre.duree_semaines
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce semestre ?')) {
      return;
    }

    try {
      await adminService.deleteSemestre(id);
      setSemestres(semestres.filter(s => s.id !== id));
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({
      nom: '',
      numero: 1,
      filiere_id: 0,
      credits_total: undefined,
      duree_semaines: undefined
    });
    setShowForm(false);
    setEditingSemestre(null);
    setError('');
  };

  const getFiliereInfo = (filiereId: number) => {
    const filiere = filieres.find(f => f.id === filiereId);
    return filiere ? { nom: filiere.nom, code: filiere.code } : { nom: 'Inconnue', code: '???' };
  };

  const generateSemestreName = (numero: number) => {
    return `Semestre ${numero}`;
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
        <h1 className="text-2xl font-bold text-gray-900">Gestion des Semestres</h1>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary"
        >
          + Nouveau Semestre
        </button>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded-md">
          {error}
        </div>
      )}

      {/* Filter by Filiere */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Filtrer par filière
        </label>
        <select
          className="input-field max-w-xs"
          value={selectedFiliereFilter}
          onChange={(e) => setSelectedFiliereFilter(e.target.value ? parseInt(e.target.value) : '')}
        >
          <option value="">Toutes les filières</option>
          {filieres.map((filiere) => (
            <option key={filiere.id} value={filiere.id}>
              {filiere.code} - {filiere.nom}
            </option>
          ))}
        </select>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-xl font-bold mb-4">
                {editingSemestre ? 'Modifier le Semestre' : 'Nouveau Semestre'}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Filière *
                  </label>
                  <select
                    required
                    className="input-field mt-1"
                    value={formData.filiere_id}
                    onChange={(e) => setFormData({ ...formData, filiere_id: parseInt(e.target.value) })}
                  >
                    <option value={0}>Sélectionner une filière...</option>
                    {filieres.map((filiere) => (
                      <option key={filiere.id} value={filiere.id}>
                        {filiere.code} - {filiere.nom}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Numéro de semestre *
                  </label>
                  <select
                    required
                    className="input-field mt-1"
                    value={formData.numero}
                    onChange={(e) => {
                      const numero = parseInt(e.target.value);
                      setFormData({
                        ...formData,
                        numero,
                        nom: generateSemestreName(numero)
                      });
                    }}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                      <option key={num} value={num}>
                        S{num}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Nom du semestre
                  </label>
                  <input
                    type="text"
                    className="input-field mt-1"
                    value={formData.nom}
                    onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                    placeholder="Sera généré automatiquement"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Laissez vide pour générer automatiquement: "Semestre {formData.numero}"
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Credits totaux
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    className="input-field mt-1"
                    value={formData.credits_total || ''}
                    onChange={(e) => setFormData({ ...formData, credits_total: e.target.value ? parseInt(e.target.value) : undefined })}
                    placeholder="30"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Durée en semaines
                  </label>
                  <input
                    type="number"
                    min="8"
                    max="24"
                    className="input-field mt-1"
                    value={formData.duree_semaines || ''}
                    onChange={(e) => setFormData({ ...formData, duree_semaines: e.target.value ? parseInt(e.target.value) : undefined })}
                    placeholder="16"
                  />
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    type="submit"
                    className="btn-primary flex-1"
                    disabled={!formData.filiere_id}
                  >
                    {editingSemestre ? 'Modifier' : 'Créer'}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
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

      {/* Semestres List */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {semestres.map((semestre) => {
          const filiereInfo = getFiliereInfo(semestre.filiere_id);
          return (
            <div key={semestre.id} className="card">
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-semibold text-gray-900">
                  {filiereInfo.code} - {semestre.nom}
                </h3>
                <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">
                  S{semestre.numero}
                </span>
              </div>

              <div className="space-y-1 text-sm text-gray-600 mb-4">
                <div><strong>Filière:</strong> {filiereInfo.nom}</div>
                {semestre.credits_total && (
                  <div><strong>Crédits:</strong> {semestre.credits_total}</div>
                )}
                {semestre.duree_semaines && (
                  <div><strong>Durée:</strong> {semestre.duree_semaines} semaines</div>
                )}
              </div>

              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(semestre)}
                  className="btn-secondary text-sm flex-1"
                >
                  Modifier
                </button>
                <button
                  onClick={() => handleDelete(semestre.id)}
                  className="btn-danger text-sm flex-1"
                >
                  Supprimer
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {semestres.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 text-lg mb-4">
            {selectedFiliereFilter
              ? `Aucun semestre trouvé pour cette filière`
              : `Aucun semestre trouvé`
            }
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="btn-primary"
          >
            Créer le premier semestre
          </button>
        </div>
      )}
    </div>
  );
};

export default SemestresPage;