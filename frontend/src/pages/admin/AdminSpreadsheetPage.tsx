import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import type { Filiere, Semestre, Module, Groupe } from '../../types/api';

const AdminSpreadsheetPage: React.FC = () => {
  // Navigation state
  const [filieres, setFilieres] = useState<Filiere[]>([]);
  const [semestres, setSemestres] = useState<Semestre[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [groupes, setGroupes] = useState<Groupe[]>([]);

  // Selection state
  const [selectedFiliere, setSelectedFiliere] = useState<number | null>(null);
  const [selectedSemestre, setSelectedSemestre] = useState<number | null>(null);
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);
  const [selectedGroupe, setSelectedGroupe] = useState<Groupe | null>(null);

  // Data state
  const [spreadsheetData, setSpreadsheetData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // UI state
  const [selectedSeances, setSelectedSeances] = useState<number[]>([]);
  const [remarqueModal, setRemarqueModal] = useState<{isOpen: boolean, studentIndex: number, remarques: string}>({
    isOpen: false,
    studentIndex: -1,
    remarques: ''
  });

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
      loadSpreadsheetData();
    } else {
      setSpreadsheetData(null);
    }
  }, [selectedGroupe, selectedModule]);

  const loadFilieres = async () => {
    try {
      const data = await adminService.getFilieres();
      setFilieres(data);
    } catch (error) {
      console.error('Error loading filieres:', error);
      setError('Erreur lors du chargement des filières');
    }
  };

  const loadSemestres = async () => {
    if (!selectedFiliere) return;
    try {
      const data = await adminService.getSemestresByFiliere(selectedFiliere);
      setSemestres(data);
    } catch (error) {
      console.error('Error loading semestres:', error);
      setError('Erreur lors du chargement des semestres');
    }
  };

  const loadModules = async () => {
    if (!selectedSemestre) return;
    try {
      const data = await adminService.getModulesBySemestre(selectedSemestre);
      setModules(data);
    } catch (error) {
      console.error('Error loading modules:', error);
      setError('Erreur lors du chargement des modules');
    }
  };

  const loadGroupes = async () => {
    if (!selectedModule) return;
    try {
      const data = await adminService.getGroupesByModule(selectedModule.id);
      setGroupes(data);
    } catch (error) {
      console.error('Error loading groupes:', error);
      setError('Erreur lors du chargement des groupes');
    }
  };

  const loadSpreadsheetData = async () => {
    if (!selectedModule || !selectedGroupe) return;
    try {
      setLoading(true);
      const data = await adminService.getModuleSpreadsheetData(selectedModule.id, selectedGroupe.id);
      setSpreadsheetData(data);
    } catch (error) {
      console.error('Error loading spreadsheet data:', error);
      setError('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const handleCellChange = (studentIndex: number, field: string, value: any, seanceNum?: number) => {
    if (!spreadsheetData) return;

    const updatedData = { ...spreadsheetData };
    const student = updatedData.students_data[studentIndex];

    if (field.startsWith('presence_')) {
      const presenceField = field.replace('presence_', '');
      if (!student.presences[seanceNum!]) {
        student.presences[seanceNum!] = {
          id: 0,
          present: true,
          retard: false,
          retard_minutes: 0,
          absence_justifiee: false,
          motif_absence: '',
          date_seance: new Date().toISOString().split('T')[0]
        };
      }
      student.presences[seanceNum!][presenceField] = value;
    } else if (field.startsWith('note_tp_')) {
      const noteField = field.replace('note_tp_', '');
      if (!student.notes_tp[seanceNum!]) {
        student.notes_tp[seanceNum!] = {
          id: 0,
          note: '',
          note_sur: 20,
          commentaires: '',
          date_evaluation: new Date().toISOString().split('T')[0]
        };
      }
      student.notes_tp[seanceNum!][noteField] = value;
    } else if (field.startsWith('note_exam_')) {
      const examField = field.replace('note_exam_', '');
      if (!student.note_examen_pratique) {
        student.note_examen_pratique = {
          id: 0,
          note: '',
          note_sur: 20,
          commentaires: '',
          date_evaluation: new Date().toISOString().split('T')[0]
        };
      }
      student.note_examen_pratique[examField] = value;
    } else if (field === 'remarques') {
      student.remarques = value;
    }

    // Recalculate final grade
    const tpNotes = Object.values(student.notes_tp);
    let tpAverage = 0;
    if (tpNotes.length > 0) {
      // Filter out empty or zero notes for TP average calculation
      const validTpNotes = tpNotes.filter((note: any) => note.note !== '' && note.note !== null && note.note > 0);
      if (validTpNotes.length > 0) {
        tpAverage = validTpNotes.reduce((sum: number, note: any) => sum + (note.note * 20 / note.note_sur), 0) / validTpNotes.length;
      }
    }

    let examNote = 0;
    if (student.note_examen_pratique && student.note_examen_pratique.note !== '' && student.note_examen_pratique.note !== null && student.note_examen_pratique.note > 0) {
      examNote = student.note_examen_pratique.note * 20 / student.note_examen_pratique.note_sur;
    }

    // Calculate final grade: if both TP and exam have values, take average; otherwise take the one that has a value
    if (tpAverage > 0 && examNote > 0) {
      student.note_finale = (tpAverage + examNote) / 2;
    } else if (tpAverage > 0) {
      student.note_finale = tpAverage;
    } else if (examNote > 0) {
      student.note_finale = examNote;
    } else {
      student.note_finale = 0;
    }

    setSpreadsheetData(updatedData);
  };

  const saveData = async () => {
    if (!selectedModule || !selectedGroupe || !spreadsheetData) return;

    try {
      setSaving(true);
      const result = await adminService.saveModuleSpreadsheetData(
        selectedModule.id,
        selectedGroupe.id,
        { students_data: spreadsheetData.students_data }
      );

      if (result.errors && result.errors.length > 0) {
        setError(`Sauvegarde partiellement réussie. Erreurs: ${result.errors.join(', ')}`);
      } else {
        setError('');
        alert(`Données sauvegardées avec succès! ${result.saved_presences} présences et ${result.saved_notes} notes sauvegardées.`);
      }

      // Reload data to get updated IDs
      await loadSpreadsheetData();
    } catch (error) {
      console.error('Error saving data:', error);
      setError('Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const resetSelection = () => {
    setSelectedFiliere(null);
    setSelectedSemestre(null);
    setSelectedModule(null);
    setSelectedGroupe(null);
    setSpreadsheetData(null);
    setError('');
  };

  const generateSeanceColumns = () => {
    if (!selectedModule) return [];
    const seances = [];
    for (let i = 1; i <= selectedModule.nombre_seances_tp; i++) {
      seances.push(i);
    }
    return seances;
  };

  const toggleSeance = (seance: number) => {
    setSelectedSeances(prev =>
      prev.includes(seance)
        ? prev.filter(s => s !== seance)
        : [...prev, seance].sort((a, b) => a - b)
    );
  };

  const openRemarqueModal = (studentIndex: number) => {
    const studentData = spreadsheetData?.students_data[studentIndex];
    setRemarqueModal({
      isOpen: true,
      studentIndex,
      remarques: studentData?.remarques || ''
    });
  };

  const saveRemarque = () => {
    if (remarqueModal.studentIndex >= 0) {
      handleCellChange(remarqueModal.studentIndex, 'remarques', remarqueModal.remarques);
    }
    setRemarqueModal({ isOpen: false, studentIndex: -1, remarques: '' });
  };

  const exportToExcel = () => {
    if (!spreadsheetData || !selectedModule || !selectedGroupe) return;

    try {
      // Prepare CSV data
      const csvData: string[] = [];

      // Headers
      const headers = [
        'Nom',
        'Prénom',
        'Numéro Apogée',
      ];

      // Add presence headers for all sessions
      generateSeanceColumns().forEach(seance => {
        headers.push(`Présence S${seance}`);
      });

      // Add TP note headers for all sessions
      generateSeanceColumns().forEach(seance => {
        headers.push(`Note TP S${seance}`);
      });

      headers.push('Examen Pratique', 'Note Finale', 'Remarques');

      // Add header row to CSV
      csvData.push(headers.join(','));

      // Add student data
      spreadsheetData.students_data.forEach((studentData: any) => {
        const row: string[] = [
          `"${studentData.etudiant.nom}"`,
          `"${studentData.etudiant.prenom}"`,
          `"${studentData.etudiant.numero_apogee}"`,
        ];

        // Add presence data for each session
        generateSeanceColumns().forEach(seance => {
          const presence = studentData.presences[seance];
          let presenceValue = '';
          if (presence) {
            if (presence.present === true) {
              presenceValue = 'P';
            } else if (presence.present === false) {
              presenceValue = presence.absence_justifiee ? 'A (J)' : 'A';
            }
          }
          row.push(`"${presenceValue}"`);
        });

        // Add TP notes for each session
        generateSeanceColumns().forEach(seance => {
          const note = studentData.notes_tp[seance];
          const noteValue = note && note.note ? `${note.note}/20` : '';
          row.push(`"${noteValue}"`);
        });

        // Add exam note and final grade
        row.push(
          `"${studentData.note_examen_pratique && studentData.note_examen_pratique.note ? `${studentData.note_examen_pratique.note}/20` : ''}"`,
          `"${studentData.note_finale.toFixed(2)}/20"`,
          `"${(studentData.remarques || '').replace(/"/g, '""')}"`
        );

        csvData.push(row.join(','));
      });

      // Create CSV content
      const csvContent = csvData.join('\n');

      // Create blob and download
      const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');

      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);

        // Generate filename with current date
        const currentDate = new Date().toLocaleDateString('fr-FR').replace(/\//g, '-');
        const filename = `${selectedModule.code}_${selectedGroupe.nom}_${currentDate}.csv`;

        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        alert('Fichier CSV exporté avec succès ! Vous pouvez l\'ouvrir avec Excel.');
      }
    } catch (error) {
      console.error('Error exporting to CSV:', error);
      alert('Erreur lors de l\'export. Veuillez réessayer.');
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Administration - Feuille de Calcul</h1>
        <div className="flex space-x-2">
          <button
            onClick={resetSelection}
            className="btn-secondary text-sm"
          >
            Réinitialiser
          </button>
          {spreadsheetData && (
            <>
              <button
                onClick={exportToExcel}
                className="btn-success text-sm"
              >
                📊 Exporter CSV
              </button>
              <button
                onClick={saveData}
                disabled={saving}
                className="btn-primary text-sm"
              >
                {saving ? 'Sauvegarde...' : 'Sauvegarder Tout'}
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded-md">
          {error}
        </div>
      )}

      {/* Navigation Selection */}
      <div className="bg-white p-4 rounded-lg shadow-sm mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Filière Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Filière</label>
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
            <label className="block text-sm font-medium text-gray-700 mb-1">Semestre</label>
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
            <label className="block text-sm font-medium text-gray-700 mb-1">Module</label>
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
            <label className="block text-sm font-medium text-gray-700 mb-1">Groupe</label>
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

      {/* Session Selection */}
      {spreadsheetData && !loading && (
        <div className="bg-white p-4 rounded-lg shadow-sm mb-4">
          <div className="mb-3">
            <h3 className="text-sm font-medium text-gray-700 mb-2">
              Sélectionner les séances à afficher ({selectedModule?.nombre_seances_tp} séances disponibles)
            </h3>
            <div className="flex flex-wrap gap-2">
              {generateSeanceColumns().map((seance) => (
                <button
                  key={seance}
                  onClick={() => toggleSeance(seance)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    selectedSeances.includes(seance)
                      ? 'bg-blue-100 text-blue-700 border border-blue-300'
                      : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
                  }`}
                >
                  Séance {seance}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between text-sm text-gray-500">
            <div>
              {selectedSeances.length} séance(s) sélectionnée(s) • {spreadsheetData.students_data?.length} étudiants
            </div>
            <div className="text-xs text-gray-400">
              💡 Cliquez sur les séances pour les afficher dans le tableau
            </div>
          </div>
        </div>
      )}

      {/* Spreadsheet */}
      {loading && (
        <div className="flex justify-center py-8">
          <div className="text-gray-500">Chargement des données...</div>
        </div>
      )}

      {spreadsheetData && !loading && (
        <div className="bg-white rounded-lg shadow-sm overflow-x-auto">
          <table className="min-w-full border-collapse">
            <thead className="bg-gray-50">
              <tr>
                <th className="sticky left-0 bg-gray-50 px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase border-r">
                  Étudiant
                </th>

                {/* Selected Sessions - Presence columns */}
                {selectedSeances.map((seance) => (
                  <th key={`presence-${seance}`} className="px-2 py-3 text-center text-xs font-medium text-gray-500 uppercase border-r">
                    Présence S{seance}
                  </th>
                ))}

                {/* Selected Sessions - TP Notes columns */}
                {selectedSeances.map((seance) => (
                  <th key={`note-${seance}`} className="px-2 py-3 text-center text-xs font-medium text-gray-500 uppercase border-r">
                    Note TP S{seance}
                  </th>
                ))}

                {/* Fixed columns */}
                <th className="px-2 py-3 text-center text-xs font-medium text-gray-500 uppercase border-r">
                  Examen Pratique
                </th>
                <th className="px-2 py-3 text-center text-xs font-medium text-gray-500 uppercase border-r">
                  Note Finale
                </th>
                <th className="px-2 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                  Remarques
                </th>
              </tr>
            </thead>
            <tbody className="bg-white">
              {spreadsheetData.students_data.map((studentData: any, studentIndex: number) => (
                <tr key={studentData.etudiant.id} className="hover:bg-gray-50">
                  {/* Student info */}
                  <td className="sticky left-0 bg-white px-4 py-3 border-r">
                    <div className="text-sm font-medium text-gray-900">
                      <Link
                        to={`/admin/etudiant/${studentData.etudiant.id}`}
                        className="text-primary-600 hover:text-primary-800 hover:underline"
                      >
                        {studentData.etudiant.prenom} {studentData.etudiant.nom}
                      </Link>
                    </div>
                    <div className="text-sm text-gray-500">
                      {studentData.etudiant.numero_apogee}
                    </div>
                  </td>

                  {/* Selected Sessions - Presence cells */}
                  {selectedSeances.map((seance) => {
                    const presence = studentData.presences[seance] || {};
                    const isPresent = presence.present === true;
                    const isAbsent = presence.present === false;
                    const isUndefined = presence.present === undefined || presence.present === null;

                    // Determine background color based on presence status
                    let bgColor = 'bg-white'; // Default (undefined/null)
                    if (isPresent) {
                      bgColor = 'bg-green-50';
                    } else if (isAbsent) {
                      bgColor = 'bg-red-50';
                    }

                    return (
                      <td key={`presence-${seance}`} className={`px-2 py-3 text-center border-r ${bgColor}`}>
                        <div className="flex flex-col space-y-1">
                          <label className="flex items-center space-x-1">
                            <input
                              type="checkbox"
                              checked={isPresent}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  handleCellChange(studentIndex, 'presence_present', true, seance);
                                } else {
                                  handleCellChange(studentIndex, 'presence_present', undefined, seance);
                                }
                              }}
                              className="h-3 w-3 text-green-600"
                            />
                            <span className={`text-xs ${isPresent ? 'text-green-700 font-medium' : 'text-gray-600'}`}>P</span>
                          </label>
                          <label className="flex items-center space-x-1">
                            <input
                              type="checkbox"
                              checked={isAbsent}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  handleCellChange(studentIndex, 'presence_present', false, seance);
                                } else {
                                  handleCellChange(studentIndex, 'presence_present', undefined, seance);
                                }
                              }}
                              className="h-3 w-3 text-red-600"
                            />
                            <span className={`text-xs ${isAbsent ? 'text-red-700 font-medium' : 'text-gray-600'}`}>A</span>
                          </label>
                          {isAbsent && (
                            <label className="flex items-center space-x-1">
                              <input
                                type="checkbox"
                                checked={presence.absence_justifiee || false}
                                onChange={(e) => handleCellChange(studentIndex, 'presence_absence_justifiee', e.target.checked, seance)}
                                className="h-3 w-3 text-blue-600"
                              />
                              <span className={`text-xs ${presence.absence_justifiee ? 'text-blue-700 font-medium' : 'text-gray-600'}`}>J</span>
                            </label>
                          )}
                        </div>
                      </td>
                    );
                  })}

                  {/* Selected Sessions - TP Notes cells */}
                  {selectedSeances.map((seance) => {
                    const note = studentData.notes_tp[seance] || {};
                    return (
                      <td key={`note-${seance}`} className="px-2 py-3 text-center border-r">
                        <div className="flex flex-col space-y-1">
                          <input
                            type="number"
                            value={note.note || ''}
                            onChange={(e) => handleCellChange(studentIndex, 'note_tp_note', e.target.value === '' ? '' : parseFloat(e.target.value) || 0, seance)}
                            className="w-16 px-1 py-0.5 text-xs border rounded text-center"
                            min="0"
                            max="20"
                            step="0.25"
                          />
                          <span className="text-xs text-gray-500">/20</span>
                        </div>
                      </td>
                    );
                  })}

                  {/* Exam note cell */}
                  <td className="px-2 py-3 text-center border-r">
                    <div className="flex flex-col space-y-1">
                      <input
                        type="number"
                        value={studentData.note_examen_pratique?.note || ''}
                        onChange={(e) => handleCellChange(studentIndex, 'note_exam_note', e.target.value === '' ? '' : parseFloat(e.target.value) || 0)}
                        className="w-16 px-1 py-0.5 text-xs border rounded text-center"
                        min="0"
                        max="20"
                        step="0.25"
                      />
                      <span className="text-xs text-gray-500">/20</span>
                    </div>
                  </td>

                  {/* Final grade cell */}
                  <td className="px-2 py-3 text-center border-r">
                    <div className={`text-sm font-medium ${
                      studentData.note_finale >= 10 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {studentData.note_finale.toFixed(2)}/20
                    </div>
                  </td>

                  {/* Remarks cell */}
                  <td className="px-2 py-3 text-center">
                    <button
                      onClick={() => openRemarqueModal(studentIndex)}
                      className={`px-3 py-1 text-xs rounded-md transition-colors ${
                        studentData.remarques
                          ? 'bg-blue-100 text-blue-700 border border-blue-300'
                          : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
                      }`}
                    >
                      {studentData.remarques ? '📝 Voir' : '✏️ Ajouter'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* No Selection State */}
      {!spreadsheetData && !loading && (
        <div className="text-center py-12">
          <div className="text-gray-500 text-lg mb-4">
            Sélectionnez une filière, un semestre, un module et un groupe pour commencer
          </div>
          <div className="text-sm text-gray-400">
            En tant qu'admin, vous avez accès à tous les modules et groupes
          </div>
        </div>
      )}

      {/* Remarque Modal */}
      {remarqueModal.isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Remarques - {spreadsheetData?.students_data[remarqueModal.studentIndex]?.etudiant?.prenom}{' '}
              {spreadsheetData?.students_data[remarqueModal.studentIndex]?.etudiant?.nom}
            </h3>

            <textarea
              value={remarqueModal.remarques}
              onChange={(e) => setRemarqueModal(prev => ({ ...prev, remarques: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              rows={5}
              placeholder="Tapez vos remarques ici..."
            />

            <div className="flex justify-end space-x-3 mt-4">
              <button
                onClick={() => setRemarqueModal({ isOpen: false, studentIndex: -1, remarques: '' })}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200"
              >
                Annuler
              </button>
              <button
                onClick={saveRemarque}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
              >
                Sauvegarder
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSpreadsheetPage;