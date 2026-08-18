import React, { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import type { Groupe, GroupeCreate, GroupeUpdate, Filiere, Semestre, User, Etudiant, EtudiantCreate } from '../../types/api';

const GroupesPage: React.FC = () => {
  const [groupes, setGroupes] = useState<Groupe[]>([]);
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [semestres, setSemestres] = useState<Semestre[]>([]);
  const [teachers, setTeachers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingGroupe, setEditingGroupe] = useState<Groupe | null>(null);
  const [error, setError] = useState('');
  const [selectedFiliereFilter, setSelectedFiliereFilter] = useState<number | ''>('');
  const [selectedSemestreFilter, setSelectedSemestreFilter] = useState<number | ''>('');
  const [selectedAnneeFilter, setSelectedAnneeFilter] = useState<string>('2024-2025');

  // Excel upload state
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [selectedGroupe, setSelectedGroupe] = useState<Groupe | null>(null);
  const [students, setStudents] = useState<Etudiant[]>([]);
  const [uploadResult, setUploadResult] = useState<any>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [studentsToConfirm, setStudentsToConfirm] = useState<EtudiantCreate[]>([]);
  const [editingStudents, setEditingStudents] = useState<EtudiantCreate[]>([]);
  const [showAddStudentForm, setShowAddStudentForm] = useState(false);
  const [newStudent, setNewStudent] = useState<EtudiantCreate>({
    nom: '',
    prenom: '',
    numero_apogee: '',
    groupe_id: 0,
    email: '',
    telephone: '',
    statut_etudiant: 'actif'
  });

  // Form state
  const [formData, setFormData] = useState<GroupeCreate>({
    nom: '',
    code: '',
    semestre_ids: [],
    enseignant_responsable_id: undefined,
    capacite_max: undefined,
    salle_principale: '',
    annee_universitaire: '2024-2025'
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadGroupes();
  }, [selectedFiliereFilter, selectedSemestreFilter, selectedAnneeFilter]);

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
      const [groupesData, filieresData, semestresData, teachersData] = await Promise.all([
        adminService.getGroupes(undefined, undefined, selectedAnneeFilter),
        adminService.getFilieres(),
        adminService.getSemestres(),
        adminService.getTeachers()
      ]);
      setGroupes(groupesData);
      setFilieres(filieresData);
      setSemestres(semestresData);
      setTeachers(teachersData);
    } catch (err: any) {
      setError('Erreur lors du chargement des données');
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadGroupes = async () => {
    try {
      const semestreId = selectedSemestreFilter || undefined;
      const filiereId = selectedFiliereFilter || undefined;
      const data = await adminService.getGroupes(semestreId, filiereId, selectedAnneeFilter);
      setGroupes(data);
    } catch (err: any) {
      setError('Erreur lors du chargement des groupes');
      console.error('Error loading groupes:', err);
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
      if (editingGroupe) {
        // Update existing groupe
        const updated = await adminService.updateGroupe(editingGroupe.id, formData);
        setGroupes(groupes.map(g => g.id === editingGroupe.id ? updated : g));
      } else {
        // Create new groupe
        const newGroupe = await adminService.createGroupe(formData);
        setGroupes([...groupes, newGroupe]);
      }

      resetForm();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Erreur lors de la sauvegarde');
    }
  };

  const handleEdit = (groupe: Groupe) => {
    setEditingGroupe(groupe);
    setFormData({
      nom: groupe.nom,
      code: groupe.code || '',
      semestre_ids: groupe.semestre_ids || [],
      enseignant_responsable_id: groupe.enseignant_responsable_id,
      capacite_max: groupe.capacite_max,
      salle_principale: groupe.salle_principale || '',
      annee_universitaire: groupe.annee_universitaire
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce groupe ?')) {
      return;
    }

    try {
      await adminService.deleteGroupe(id);
      setGroupes(groupes.filter(g => g.id !== id));
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setFormData({
      nom: '',
      code: '',
      semestre_ids: [],
      enseignant_responsable_id: undefined,
      capacite_max: undefined,
      salle_principale: '',
      annee_universitaire: selectedAnneeFilter
    });
    setShowForm(false);
    setEditingGroupe(null);
    setError('');
  };

  const getSemestreInfo = (semestreId: number) => {
    const semestre = semestres.find(s => s.id === semestreId);
    if (!semestre) return { nom: 'Inconnu', numero: 0, filiereCode: '???' };

    const filiere = filieres.find(f => f.id === semestre.filiere_id);

    return {
      nom: semestre.nom,
      numero: semestre.numero,
      filiereCode: filiere?.code || '???',
      filiereName: filiere?.nom || 'Inconnue'
    };
  };

  const getSemestresInfo = (semestreIds: number[]) => {
    if (!semestreIds || semestreIds.length === 0) return 'Aucun semestre';

    const semestresInfo = semestreIds.map(id => {
      const info = getSemestreInfo(id);
      return `${info.filiereCode}-${info.nom}`;
    });

    return semestresInfo.join(', ');
  };

  const getTeacherName = (teacherId?: number) => {
    if (!teacherId) return 'Non assigné';
    const teacher = teachers.find(t => t.id === teacherId);
    return teacher ? `${teacher.prenom} ${teacher.nom}` : 'Inconnu';
  };

  // Student management functions
  const handleManageStudents = async (groupe: Groupe) => {
    setSelectedGroupe(groupe);
    try {
      const studentsData = await adminService.getEtudiants(groupe.id);
      setStudents(studentsData);
      setShowStudentModal(true);
    } catch (err: any) {
      console.error('Error loading students:', err);
      const errorMessage = err.response?.data?.detail || err.message || 'Erreur lors du chargement des étudiants';
      setError(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !selectedGroupe) return;

    setIsUploading(true);
    setUploadResult(null);
    try {
      const result = await adminService.uploadStudentsExcel(selectedGroupe.id, file);
      setUploadResult(result);
      setStudentsToConfirm(result.students_data);
      setEditingStudents([...result.students_data]);
    } catch (err: any) {
      console.error('File upload error:', err);
      const errorMessage = err.response?.data?.detail || err.message || 'Erreur lors du téléchargement du fichier';
      setError(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmUpload = async () => {
    if (!editingStudents.length) return;

    console.log('Sending students data:', editingStudents);
    setIsUploading(true);
    try {
      const result = await adminService.confirmStudentsUpload(editingStudents);
      setStudents([...students, ...result.students]);
      setUploadResult(null);
      setStudentsToConfirm([]);
      setEditingStudents([]);
      // Reset file input
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
    } catch (err: any) {
      console.error('Upload confirmation error:', err);
      const errorMessage = err.response?.data?.detail || err.message || 'Erreur lors de la confirmation';
      setError(typeof errorMessage === 'string' ? errorMessage : JSON.stringify(errorMessage));
    } finally {
      setIsUploading(false);
    }
  };

  const handleStudentEdit = (index: number, field: string, value: string) => {
    const updated = [...editingStudents];
    updated[index] = { ...updated[index], [field]: value };
    setEditingStudents(updated);
  };

  const handleRemoveStudent = (index: number) => {
    const updated = editingStudents.filter((_, i) => i !== index);
    setEditingStudents(updated);
  };

  const handleRemoveStudentFromGroup = async (studentId: number) => {
    if (!confirm('Êtes-vous sûr de vouloir retirer cet étudiant du groupe ?')) {
      return;
    }

    setError(''); // Clear any previous errors
    console.log('Removing student ID:', studentId);

    try {
      // Set groupe_id to null to remove student from group
      await adminService.updateEtudiant(studentId, { groupe_id: null as any });
      console.log('Student removed successfully');

      // Refresh student list
      if (selectedGroupe) {
        const studentsData = await adminService.getEtudiants(selectedGroupe.id);
        setStudents(studentsData);
        console.log('Student list refreshed, new count:', studentsData.length);

        // Reload groupes to update student count
        loadGroupes();
      }

      // Show success message
      alert('Étudiant retiré du groupe avec succès');
    } catch (err: any) {
      console.error('Error removing student:', err);
      setError(err.response?.data?.detail || 'Erreur lors du retrait de l\'étudiant');
      alert('Erreur lors du retrait de l\'étudiant: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleAddManualStudent = async () => {
    if (!selectedGroupe) return;

    // Validate required fields
    if (!newStudent.nom || !newStudent.prenom || !newStudent.numero_apogee) {
      setError('Nom, prénom et numéro Apogée sont obligatoires');
      alert('Nom, prénom et numéro Apogée sont obligatoires');
      return;
    }

    setError(''); // Clear any previous errors
    console.log('Adding student to group:', selectedGroupe.id, newStudent);

    try {
      // Create student with the selected group
      const createdStudent = await adminService.createEtudiant({
        ...newStudent,
        groupe_id: selectedGroupe.id
      });
      console.log('Student created successfully:', createdStudent);

      // Refresh student list
      const studentsData = await adminService.getEtudiants(selectedGroupe.id);
      setStudents(studentsData);
      console.log('Student list refreshed, new count:', studentsData.length);

      // Reset form
      setNewStudent({
        nom: '',
        prenom: '',
        numero_apogee: '',
        groupe_id: 0,
        email: '',
        telephone: '',
        statut_etudiant: 'actif'
      });
      setShowAddStudentForm(false);
      setError('');

      // Reload groupes to update student count
      loadGroupes();

      // Show success message
      alert('Étudiant ajouté avec succès');
    } catch (err: any) {
      console.error('Error adding student:', err);
      const errorMsg = err.response?.data?.detail || 'Erreur lors de l\'ajout de l\'étudiant';
      setError(errorMsg);
      alert('Erreur: ' + errorMsg);
    }
  };

  const closeStudentModal = () => {
    setShowStudentModal(false);
    setSelectedGroupe(null);
    setStudents([]);
    setUploadResult(null);
    setStudentsToConfirm([]);
    setEditingStudents([]);
    setShowAddStudentForm(false);
    setNewStudent({
      nom: '',
      prenom: '',
      numero_apogee: '',
      groupe_id: 0,
      email: '',
      telephone: '',
      statut_etudiant: 'actif'
    });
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
        <h1 className="text-2xl font-bold text-gray-900">Gestion des Groupes</h1>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary"
        >
          + Nouveau Groupe
        </button>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded-md">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Année universitaire
          </label>
          <select
            className="input-field"
            value={selectedAnneeFilter}
            onChange={(e) => setSelectedAnneeFilter(e.target.value)}
          >
            <option value="2024-2025">2024-2025</option>
            <option value="2023-2024">2023-2024</option>
            <option value="2022-2023">2022-2023</option>
          </select>
        </div>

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
                const filiereInfo = filieres.find(f => f.id === semestre.filiere_id);
                return (
                  <option key={semestre.id} value={semestre.id}>
                    {filiereInfo?.code} - {semestre.nom}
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
                {editingGroupe ? 'Modifier le Groupe' : 'Nouveau Groupe'}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Semestres *
                  </label>
                  <div className="space-y-2">
                    <div className="text-sm text-gray-600">
                      Sélectionnez un ou plusieurs semestres (maintenir Ctrl pour sélection multiple):
                    </div>
                    <select
                      required
                      multiple
                      className="input-field mt-1 min-h-[120px]"
                      value={formData.semestre_ids}
                      onChange={(e) => {
                        const selectedValues = Array.from(e.target.selectedOptions, option => parseInt(option.value));
                        setFormData({ ...formData, semestre_ids: selectedValues });
                      }}
                    >
                      {semestres.map((semestre) => {
                        const filiere = filieres.find(f => f.id === semestre.filiere_id);
                        return (
                          <option key={semestre.id} value={semestre.id}>
                            {filiere?.code} - {semestre.nom} ({filiere?.nom})
                          </option>
                        );
                      })}
                    </select>
                    <div className="text-xs text-gray-500">
                      {formData.semestre_ids.length > 0
                        ? `${formData.semestre_ids.length} semestre(s) sélectionné(s)`
                        : 'Aucun semestre sélectionné'
                      }
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Année universitaire *
                  </label>
                  <select
                    required
                    className="input-field mt-1"
                    value={formData.annee_universitaire}
                    onChange={(e) => setFormData({ ...formData, annee_universitaire: e.target.value })}
                  >
                    <option value="2024-2025">2024-2025</option>
                    <option value="2023-2024">2023-2024</option>
                    <option value="2022-2023">2022-2023</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Nom du groupe *
                    </label>
                    <input
                      type="text"
                      required
                      className="input-field mt-1"
                      value={formData.nom}
                      onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                      placeholder="ex: TP1, Groupe A"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Code groupe
                    </label>
                    <input
                      type="text"
                      className="input-field mt-1"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      placeholder="ex: TP1_A"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Enseignant responsable
                  </label>
                  <select
                    className="input-field mt-1"
                    value={formData.enseignant_responsable_id || ''}
                    onChange={(e) => setFormData({ ...formData, enseignant_responsable_id: e.target.value ? parseInt(e.target.value) : undefined })}
                  >
                    <option value="">Aucun enseignant assigné</option>
                    {teachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.prenom} {teacher.nom}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Capacité maximale
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      className="input-field mt-1"
                      value={formData.capacite_max || ''}
                      onChange={(e) => setFormData({ ...formData, capacite_max: e.target.value ? parseInt(e.target.value) : undefined })}
                      placeholder="20"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Salle principale
                    </label>
                    <input
                      type="text"
                      className="input-field mt-1"
                      value={formData.salle_principale}
                      onChange={(e) => setFormData({ ...formData, salle_principale: e.target.value })}
                      placeholder="ex: Amphi-A, Salle-101"
                    />
                  </div>
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    type="submit"
                    className="btn-primary flex-1"
                    disabled={formData.semestre_ids.length === 0}
                  >
                    {editingGroupe ? 'Modifier' : 'Créer'}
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

      {/* Groups List */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {groupes.map((groupe) => {
          const semestresInfo = getSemestresInfo(groupe.semestre_ids);
          const teacherName = getTeacherName(groupe.enseignant_responsable_id);

          return (
            <div key={groupe.id} className="card">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-semibold text-gray-900">{groupe.nom}</h3>
                <div className="flex flex-col items-end gap-1">
                  {groupe.code && (
                    <span className="px-2 py-1 text-xs font-medium bg-indigo-100 text-indigo-800 rounded">
                      {groupe.code}
                    </span>
                  )}
                  <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded">
                    {groupe.annee_universitaire}
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-sm text-gray-600 mb-4">
                <div><strong>Semestres:</strong> {semestresInfo}</div>
                <div><strong>Enseignant:</strong> {teacherName}</div>
                {groupe.capacite_max && (
                  <div><strong>Capacité:</strong> {groupe.nombre_etudiants || 0} / {groupe.capacite_max}</div>
                )}
                {groupe.salle_principale && (
                  <div><strong>Salle principale:</strong> {groupe.salle_principale}</div>
                )}
              </div>

              <div className="flex flex-col space-y-2">
                <button
                  onClick={() => handleManageStudents(groupe)}
                  className="btn-primary text-sm w-full"
                >
                  Gérer Étudiants ({groupe.nombre_etudiants || 0})
                </button>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEdit(groupe)}
                    className="btn-secondary text-sm flex-1"
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => handleDelete(groupe.id)}
                    className="btn-danger text-sm flex-1"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {groupes.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 text-lg mb-4">
            {selectedSemestreFilter || selectedFiliereFilter
              ? `Aucun groupe trouvé pour cette sélection`
              : `Aucun groupe trouvé pour l'année ${selectedAnneeFilter}`
            }
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="btn-primary"
          >
            Créer le premier groupe
          </button>
        </div>
      )}

      {/* Student Management Modal */}
      {showStudentModal && selectedGroupe && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-6xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">
                  Gestion des Étudiants - {selectedGroupe.nom}
                </h2>
                <button
                  onClick={closeStudentModal}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Upload Section */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <h3 className="text-lg font-semibold mb-3">Importer des étudiants depuis Excel</h3>
                <div className="mb-3">
                  <p className="text-sm text-gray-600 mb-2">
                    Format requis: colonnes nom, prenom, numero_apogee (obligatoires)
                  </p>
                  <p className="text-sm text-gray-600 mb-3">
                    Colonnes optionnelles: email, telephone, date_naissance, adresse, contact_urgence, statut_etudiant
                  </p>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleFileUpload}
                    disabled={isUploading}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>
                {isUploading && (
                  <div className="text-blue-600">Traitement du fichier...</div>
                )}
              </div>

              {/* Upload Result */}
              {uploadResult && (
                <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <h4 className="font-semibold text-yellow-800 mb-2">Résultat de l'analyse</h4>
                  <div className="text-sm text-yellow-700 mb-3">
                    <p>Total de lignes: {uploadResult.total_rows}</p>
                    <p>Étudiants valides: {uploadResult.valid_students}</p>
                    <p>Erreurs: {uploadResult.errors?.length || 0}</p>
                  </div>

                  {uploadResult.errors?.length > 0 && (
                    <div className="mb-4">
                      <h5 className="font-medium text-red-700 mb-2">Erreurs détectées:</h5>
                      <ul className="text-sm text-red-600 space-y-1">
                        {uploadResult.errors.map((error: string, index: number) => (
                          <li key={index}>• {error}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {editingStudents.length > 0 && (
                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <h5 className="font-medium text-green-700">
                          Étudiants à importer ({editingStudents.length})
                        </h5>
                        <button
                          onClick={handleConfirmUpload}
                          disabled={isUploading}
                          className="btn-primary text-sm"
                        >
                          Confirmer l'import
                        </button>
                      </div>

                      <div className="max-h-96 overflow-y-auto">
                        <table className="min-w-full table-auto text-sm">
                          <thead className="bg-gray-100 sticky top-0">
                            <tr>
                              <th className="px-3 py-2 text-left">Nom</th>
                              <th className="px-3 py-2 text-left">Prénom</th>
                              <th className="px-3 py-2 text-left">N° Apogée</th>
                              <th className="px-3 py-2 text-left">Email</th>
                              <th className="px-3 py-2 text-left">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {editingStudents.map((student, index) => (
                              <tr key={index} className="border-b">
                                <td className="px-3 py-2">
                                  <input
                                    type="text"
                                    value={student.nom}
                                    onChange={(e) => handleStudentEdit(index, 'nom', e.target.value)}
                                    className="w-full px-2 py-1 border rounded text-sm"
                                  />
                                </td>
                                <td className="px-3 py-2">
                                  <input
                                    type="text"
                                    value={student.prenom}
                                    onChange={(e) => handleStudentEdit(index, 'prenom', e.target.value)}
                                    className="w-full px-2 py-1 border rounded text-sm"
                                  />
                                </td>
                                <td className="px-3 py-2">
                                  <input
                                    type="text"
                                    value={student.numero_apogee}
                                    onChange={(e) => handleStudentEdit(index, 'numero_apogee', e.target.value)}
                                    className="w-full px-2 py-1 border rounded text-sm"
                                  />
                                </td>
                                <td className="px-3 py-2">
                                  <input
                                    type="email"
                                    value={student.email || ''}
                                    onChange={(e) => handleStudentEdit(index, 'email', e.target.value)}
                                    className="w-full px-2 py-1 border rounded text-sm"
                                  />
                                </td>
                                <td className="px-3 py-2">
                                  <button
                                    onClick={() => handleRemoveStudent(index)}
                                    className="text-red-600 hover:text-red-800 text-sm"
                                  >
                                    Supprimer
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Current Students */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-lg font-semibold">
                    Étudiants actuels ({students.length})
                  </h3>
                  <button
                    onClick={() => {
                      setShowAddStudentForm(!showAddStudentForm);
                      setError('');
                    }}
                    className="btn-primary text-sm"
                  >
                    {showAddStudentForm ? 'Annuler' : '+ Ajouter un étudiant'}
                  </button>
                </div>

                {/* Manual Student Addition Form */}
                {showAddStudentForm && (
                  <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <h4 className="font-semibold mb-3">Ajouter un nouvel étudiant</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          Nom <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={newStudent.nom}
                          onChange={(e) => setNewStudent({ ...newStudent, nom: e.target.value })}
                          className="w-full px-3 py-2 border rounded text-sm"
                          placeholder="Nom de famille"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          Prénom <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={newStudent.prenom}
                          onChange={(e) => setNewStudent({ ...newStudent, prenom: e.target.value })}
                          className="w-full px-3 py-2 border rounded text-sm"
                          placeholder="Prénom"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          N° Apogée <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={newStudent.numero_apogee}
                          onChange={(e) => setNewStudent({ ...newStudent, numero_apogee: e.target.value })}
                          className="w-full px-3 py-2 border rounded text-sm"
                          placeholder="Numéro Apogée"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Email</label>
                        <input
                          type="email"
                          value={newStudent.email}
                          onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                          className="w-full px-3 py-2 border rounded text-sm"
                          placeholder="email@example.com"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Téléphone</label>
                        <input
                          type="text"
                          value={newStudent.telephone}
                          onChange={(e) => setNewStudent({ ...newStudent, telephone: e.target.value })}
                          className="w-full px-3 py-2 border rounded text-sm"
                          placeholder="Téléphone"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Statut</label>
                        <select
                          value={newStudent.statut_etudiant}
                          onChange={(e) => setNewStudent({ ...newStudent, statut_etudiant: e.target.value })}
                          className="w-full px-3 py-2 border rounded text-sm"
                        >
                          <option value="actif">Actif</option>
                          <option value="inactif">Inactif</option>
                        </select>
                      </div>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <button
                        onClick={handleAddManualStudent}
                        className="btn-primary text-sm"
                      >
                        Ajouter l'étudiant
                      </button>
                    </div>
                  </div>
                )}

                {students.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full table-auto text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="px-3 py-2 text-left">Nom</th>
                          <th className="px-3 py-2 text-left">Prénom</th>
                          <th className="px-3 py-2 text-left">N° Apogée</th>
                          <th className="px-3 py-2 text-left">Email</th>
                          <th className="px-3 py-2 text-left">Téléphone</th>
                          <th className="px-3 py-2 text-left">Statut</th>
                          <th className="px-3 py-2 text-left">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {students.map((student) => (
                          <tr key={student.id} className="border-b hover:bg-gray-50">
                            <td className="px-3 py-2">{student.nom}</td>
                            <td className="px-3 py-2">{student.prenom}</td>
                            <td className="px-3 py-2">{student.numero_apogee}</td>
                            <td className="px-3 py-2">{student.email || '-'}</td>
                            <td className="px-3 py-2">{student.telephone || '-'}</td>
                            <td className="px-3 py-2">
                              <span className={`px-2 py-1 rounded text-xs ${
                                student.statut_etudiant === 'actif'
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}>
                                {student.statut_etudiant || 'actif'}
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              <button
                                onClick={() => handleRemoveStudentFromGroup(student.id)}
                                className="text-red-600 hover:text-red-800 text-sm font-medium"
                                title="Retirer du groupe"
                              >
                                Retirer
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    Aucun étudiant dans ce groupe
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GroupesPage;