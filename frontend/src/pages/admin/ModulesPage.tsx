import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import type { Module, ModuleCreate, ModuleUpdate, Filiere, Semestre } from '../../types/api';

const ModulesPage: React.FC = () => {
  const [modules, setModules] = useState<Module[]>([]);
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [semestres, setSemestres] = useState<Semestre[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [error, setError] = useState('');
  const [selectedFiliereFilter, setSelectedFiliereFilter] = useState<number | ''>('');
  const [selectedSemestreFilter, setSelectedSemestreFilter] = useState<number | ''>('');

  // Form state
  const [formData, setFormData] = useState<ModuleCreate>({
    nom: '',
    code: '',
    semestre_id: 0,
    filiere_id: 0,
    nombre_seances_tp: 12,
    credits: undefined,
    coefficient: undefined,
    objectifs: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadModules();
  }, [selectedFiliereFilter, selectedSemestreFilter]);

  useEffect(() => {
    // Load semestres when filiere changes
    if (selectedFiliereFilter) {
      loadSemestresForFiliere(selectedFiliereFilter);
    } else {
      loadAllSemestres();
    }
  }, [selectedFiliereFilter]);

  const loadData = async () => {
    try {
      setLoading(true);
      // Load filieres, semestres, and modules
      const [filieresData, semestresData, modulesData] = await Promise.all([
        adminService.getFilieres(),
        adminService.getSemestres(),
        adminService.getModules()
      ]);
      setFilieres(filieresData);
      setSemestres(semestresData);
      setModules(modulesData);
    } catch (err: any) {
      setError('Erreur lors du chargement des données');
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadModules = async () => {
    try {
      const filiereId = selectedFiliereFilter || undefined;
      const semestreId = selectedSemestreFilter || undefined;
      const data = await adminService.getModules(semestreId, filiereId);
      setModules(data);
    } catch (err: any) {
      setError('Erreur lors du chargement des modules');
      console.error('Error loading modules:', err);
    }
  };

  const loadAllSemestres = async () => {
    try {
      const data = await adminService.getSemestres();
      setSemestres(data);
    } catch (err: any) {
      console.error('Error loading semestres:', err);
    }
  };

  const loadSemestresForFiliere = async (filiereId: number) => {
    try {
      const data = await adminService.getSemestres(filiereId);
      setSemestres(data);
      // Reset semester filter if current selection doesn't belong to new filiere
      if (selectedSemestreFilter) {
        const semestre = data.find(s => s.id === selectedSemestreFilter);
        if (!semestre) {
          setSelectedSemestreFilter('');
        }
      }
    } catch (err: any) {
      console.error('Error loading semestres for filiere:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (editingModule) {
        // Update existing module
        const updated = await adminService.updateModule(editingModule.id, formData);
        setModules(modules.map(m => m.id === editingModule.id ? updated : m));
      } else {
        // Create new module
        const newModule = await adminService.createModule(formData);
        setModules([...modules, newModule]);
      }

      resetForm();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Erreur lors de la sauvegarde');
    }
  };

  const handleEdit = (module: Module) => {
    setEditingModule(module);
    setFormData({
      nom: module.nom,
      code: module.code,
      semestre_id: module.semestre_id,
      filiere_id: module.filiere_id,
      nombre_seances_tp: module.nombre_seances_tp,
      credits: module.credits,
      coefficient: module.coefficient,
      objectifs: module.objectifs || ''
    });
    // Load semestres for the selected filiere
    loadSemestresForFiliere(module.filiere_id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce module ?')) {
      return;
    }

    try {
      await adminService.deleteModule(id);
      setModules(modules.filter(m => m.id !== id));
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({
      nom: '',
      code: '',
      semestre_id: 0,
      filiere_id: 0,
      nombre_seances_tp: 12,
      credits: undefined,
      coefficient: undefined,
      objectifs: ''
    });
    setShowForm(false);
    setEditingModule(null);
    setError('');
  };

  const getFiliereInfo = (filiereId: number) => {
    const filiere = filieres.find(f => f.id === filiereId);
    return filiere ? { nom: filiere.nom, code: filiere.code } : { nom: 'Inconnue', code: '???' };
  };

  const getSemestreInfo = (semestreId: number) => {
    const semestre = semestres.find(s => s.id === semestreId);
    return semestre ? { nom: semestre.nom, numero: semestre.numero } : { nom: 'Inconnu', numero: 0 };
  };

  const getAvailableSemestres = () => {
    if (formData.filiere_id) {
      return semestres.filter(s => s.filiere_id === formData.filiere_id);
    }
    return semestres;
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
        <h1 className="text-2xl font-bold text-gray-900">Gestion des Modules</h1>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary"
        >
          + Nouveau Module
        </button>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded-md">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Filtrer par filière
          </label>
          <select
            className="input-field"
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

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Filtrer par semestre
          </label>
          <select
            className="input-field"
            value={selectedSemestreFilter}
            onChange={(e) => setSelectedSemestreFilter(e.target.value ? parseInt(e.target.value) : '')}
          >
            <option value="">Tous les semestres</option>
            {semestres
              .filter(s => !selectedFiliereFilter || s.filiere_id === selectedFiliereFilter)
              .map((semestre) => {
                const filiereInfo = getFiliereInfo(semestre.filiere_id);
                return (
                  <option key={semestre.id} value={semestre.id}>
                    {filiereInfo.code} - {semestre.nom}
                  </option>
                );
              })}
          </select>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-xl font-bold mb-4">
                {editingModule ? 'Modifier le Module' : 'Nouveau Module'}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Filière *
                    </label>
                    <select
                      required
                      className="input-field mt-1"
                      value={formData.filiere_id}
                      onChange={(e) => {
                        const filiereId = parseInt(e.target.value);
                        setFormData({ ...formData, filiere_id: filiereId, semestre_id: 0 });
                        if (filiereId) {
                          loadSemestresForFiliere(filiereId);
                        }
                      }}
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
                      Semestre *
                    </label>
                    <select
                      required
                      disabled={!formData.filiere_id}
                      className="input-field mt-1 disabled:bg-gray-100"
                      value={formData.semestre_id}
                      onChange={(e) => setFormData({ ...formData, semestre_id: parseInt(e.target.value) })}
                    >
                      <option value={0}>Sélectionner un semestre...</option>
                      {getAvailableSemestres().map((semestre) => (
                        <option key={semestre.id} value={semestre.id}>
                          S{semestre.numero} - {semestre.nom}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Nom du module *
                    </label>
                    <input
                      type="text"
                      required
                      className="input-field mt-1"
                      value={formData.nom}
                      onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                      placeholder="ex: Programmation C"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Code module *
                    </label>
                    <input
                      type="text"
                      required
                      className="input-field mt-1"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      placeholder="ex: PROG_C"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Nombre de séances TP *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="20"
                      className="input-field mt-1"
                      value={formData.nombre_seances_tp}
                      onChange={(e) => setFormData({ ...formData, nombre_seances_tp: parseInt(e.target.value) })}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Crédits
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      className="input-field mt-1"
                      value={formData.credits || ''}
                      onChange={(e) => setFormData({ ...formData, credits: e.target.value ? parseInt(e.target.value) : undefined })}
                      placeholder="3"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Coefficient
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="3"
                      className="input-field mt-1"
                      value={formData.coefficient || ''}
                      onChange={(e) => setFormData({ ...formData, coefficient: e.target.value ? parseFloat(e.target.value) : undefined })}
                      placeholder="1.5"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Objectifs du module
                  </label>
                  <textarea
                    className="input-field mt-1"
                    rows={3}
                    value={formData.objectifs}
                    onChange={(e) => setFormData({ ...formData, objectifs: e.target.value })}
                    placeholder="Décrire les objectifs pédagogiques du module..."
                  />
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    type="submit"
                    className="btn-primary flex-1"
                    disabled={!formData.filiere_id || !formData.semestre_id}
                  >
                    {editingModule ? 'Modifier' : 'Créer'}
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

      {/* Modules List */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {modules.map((module) => {
          const filiereInfo = getFiliereInfo(module.filiere_id);
          const semestreInfo = getSemestreInfo(module.semestre_id);
          return (
            <div key={module.id} className="card">
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-semibold text-gray-900">{module.nom}</h3>
                <span className="px-2 py-1 text-xs font-medium bg-purple-100 text-purple-800 rounded">
                  {module.code}
                </span>
              </div>

              <div className="space-y-1 text-sm text-gray-600 mb-4">
                <div><strong>Filière:</strong> {filiereInfo.code} - {filiereInfo.nom}</div>
                <div><strong>Semestre:</strong> S{semestreInfo.numero} - {semestreInfo.nom}</div>
                <div><strong>Séances TP:</strong> {module.nombre_seances_tp}</div>
                {module.credits && (
                  <div><strong>Crédits:</strong> {module.credits}</div>
                )}
                {module.coefficient && (
                  <div><strong>Coefficient:</strong> {module.coefficient}</div>
                )}
              </div>

              {module.objectifs && (
                <div className="text-sm text-gray-500 mb-4">
                  <strong>Objectifs:</strong> {module.objectifs.substring(0, 100)}{module.objectifs.length > 100 ? '...' : ''}
                </div>
              )}

              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(module)}
                  className="btn-secondary text-sm flex-1"
                >
                  Modifier
                </button>
                <button
                  onClick={() => handleDelete(module.id)}
                  className="btn-danger text-sm flex-1"
                >
                  Supprimer
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {modules.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 text-lg mb-4">
            {selectedFiliereFilter || selectedSemestreFilter
              ? `Aucun module trouvé pour cette sélection`
              : `Aucun module trouvé`
            }
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="btn-primary"
          >
            Créer le premier module
          </button>
        </div>
      )}
    </div>
  );
};

export default ModulesPage;