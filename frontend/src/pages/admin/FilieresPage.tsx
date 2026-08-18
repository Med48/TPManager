import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import type { Filiere, FiliereCreate, FiliereUpdate } from '../../types/api';

const FilieresPage: React.FC = () => {
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingFiliere, setEditingFiliere] = useState<Filiere | null>(null);
  const [error, setError] = useState('');

  // Form state
  const [formData, setFormData] = useState<FiliereCreate>({
    nom: '',
    code: '',
    description: '',
    responsable: '',
    departement: '',
    niveau_diplome: '',
    duree_formation: undefined
  });

  useEffect(() => {
    loadFilieres();
  }, []);

  const loadFilieres = async () => {
    try {
      setLoading(true);
      const data = await adminService.getFilieres();
      setFilieres(data);
    } catch (err: any) {
      setError('Erreur lors du chargement des filières');
      console.error('Error loading filières:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (editingFiliere) {
        // Update existing filière
        const updated = await adminService.updateFiliere(editingFiliere.id, formData);
        setFilieres(filieres.map(f => f.id === editingFiliere.id ? updated : f));
      } else {
        // Create new filière
        const newFiliere = await adminService.createFiliere(formData);
        setFilieres([...filieres, newFiliere]);
      }

      // Reset form
      setFormData({
        nom: '',
        code: '',
        description: '',
        responsable: '',
        departement: '',
        niveau_diplome: '',
        duree_formation: undefined
      });
      setShowForm(false);
      setEditingFiliere(null);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Erreur lors de la sauvegarde');
    }
  };

  const handleEdit = (filiere: Filiere) => {
    setEditingFiliere(filiere);
    setFormData({
      nom: filiere.nom,
      code: filiere.code,
      description: filiere.description || '',
      responsable: filiere.responsable || '',
      departement: filiere.departement || '',
      niveau_diplome: filiere.niveau_diplome || '',
      duree_formation: filiere.duree_formation
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette filière ?')) {
      return;
    }

    try {
      await adminService.deleteFiliere(id);
      setFilieres(filieres.filter(f => f.id !== id));
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({
      nom: '',
      code: '',
      description: '',
      responsable: '',
      departement: '',
      niveau_diplome: '',
      duree_formation: undefined
    });
    setShowForm(false);
    setEditingFiliere(null);
    setError('');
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
        <h1 className="text-2xl font-bold text-gray-900">Gestion des Filières</h1>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary"
        >
          + Nouvelle Filière
        </button>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded-md">
          {error}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-xl font-bold mb-4">
                {editingFiliere ? 'Modifier la Filière' : 'Nouvelle Filière'}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Nom *
                </label>
                <input
                  type="text"
                  required
                  className="input-field mt-1"
                  value={formData.nom}
                  onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                  placeholder="ex: Informatique"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Code *
                </label>
                <input
                  type="text"
                  required
                  className="input-field mt-1"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="ex: INFO"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  className="input-field mt-1"
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Description de la filière..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Responsable
                </label>
                <input
                  type="text"
                  className="input-field mt-1"
                  value={formData.responsable}
                  onChange={(e) => setFormData({ ...formData, responsable: e.target.value })}
                  placeholder="Nom du responsable"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Département
                </label>
                <input
                  type="text"
                  className="input-field mt-1"
                  value={formData.departement}
                  onChange={(e) => setFormData({ ...formData, departement: e.target.value })}
                  placeholder="Département"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Niveau Diplôme
                </label>
                <select
                  className="input-field mt-1"
                  value={formData.niveau_diplome}
                  onChange={(e) => setFormData({ ...formData, niveau_diplome: e.target.value })}
                >
                  <option value="">Sélectionner...</option>
                  <option value="Licence">Licence</option>
                  <option value="Master">Master</option>
                  <option value="Doctorat">Doctorat</option>
                  <option value="DUT">DUT</option>
                  <option value="BTS">BTS</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Durée Formation (années)
                </label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  className="input-field mt-1"
                  value={formData.duree_formation || ''}
                  onChange={(e) => setFormData({ ...formData, duree_formation: e.target.value ? parseInt(e.target.value) : undefined })}
                  placeholder="3"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  className="btn-primary flex-1"
                >
                  {editingFiliere ? 'Modifier' : 'Créer'}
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

      {/* Filières List */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filieres.map((filiere) => (
          <div key={filiere.id} className="card">
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-lg font-semibold text-gray-900">{filiere.nom}</h3>
              <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                {filiere.code}
              </span>
            </div>

            {filiere.description && (
              <p className="text-gray-600 text-sm mb-3">{filiere.description}</p>
            )}

            <div className="space-y-1 text-sm text-gray-500 mb-4">
              {filiere.responsable && (
                <div><strong>Responsable:</strong> {filiere.responsable}</div>
              )}
              {filiere.departement && (
                <div><strong>Département:</strong> {filiere.departement}</div>
              )}
              {filiere.niveau_diplome && (
                <div><strong>Niveau:</strong> {filiere.niveau_diplome}</div>
              )}
              {filiere.duree_formation && (
                <div><strong>Durée:</strong> {filiere.duree_formation} an(s)</div>
              )}
            </div>

            <div className="flex space-x-2">
              <button
                onClick={() => handleEdit(filiere)}
                className="btn-secondary text-sm flex-1"
              >
                Modifier
              </button>
              <button
                onClick={() => handleDelete(filiere.id)}
                className="btn-danger text-sm flex-1"
              >
                Supprimer
              </button>
            </div>
          </div>
        ))}
      </div>

      {filieres.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 text-lg mb-4">Aucune filière trouvée</div>
          <button
            onClick={() => setShowForm(true)}
            className="btn-primary"
          >
            Créer la première filière
          </button>
        </div>
      )}
    </div>
  );
};

export default FilieresPage;