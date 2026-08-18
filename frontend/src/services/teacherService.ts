import { apiService } from './api';
import type {
  Filiere,
  Semestre,
  Module,
  Groupe,
  TeacherModule,
  Etudiant,
  Presence,
  PresenceCreate,
  PresenceUpdate,
  Note,
  NoteCreate,
  NoteUpdate
} from '../types/api';

class TeacherService {
  async getDashboard(): Promise<any> {
    return apiService.get('/teacher/dashboard');
  }

  // Get teacher's assigned modules for a specific academic year
  async getMyAssignments(anneeUniversitaire?: string): Promise<TeacherModule[]> {
    const params = anneeUniversitaire ? { annee_universitaire: anneeUniversitaire } : {};
    return apiService.get<TeacherModule[]>('/teacher/my-assignments', { params });
  }

  // Get modules assigned to the current teacher
  async getMyModules(anneeUniversitaire?: string): Promise<Module[]> {
    const params = anneeUniversitaire ? { annee_universitaire: anneeUniversitaire } : {};
    return apiService.get<Module[]>('/teacher/my-modules', { params });
  }

  // Navigation data for teacher interface
  async getFilieres(): Promise<Filiere[]> {
    return apiService.get('/teacher/filieres');
  }

  async getSemestres(): Promise<Semestre[]> {
    return apiService.get<Semestre[]>('/teacher/semestres');
  }

  async getSemestresByFiliere(filiereId: number): Promise<Semestre[]> {
    return apiService.get(`/teacher/filieres/${filiereId}/semestres`);
  }

  async getModulesBySemestre(semestreId: number): Promise<Module[]> {
    return apiService.get(`/teacher/semestres/${semestreId}/modules`);
  }

  async getGroupesByModule(moduleId: number): Promise<Groupe[]> {
    return apiService.get(`/teacher/modules/${moduleId}/groupes`);
  }

  // Check if teacher has access to a specific module
  async hasAccessToModule(moduleId: number, anneeUniversitaire?: string): Promise<boolean> {
    try {
      const params = anneeUniversitaire ? { annee_universitaire: anneeUniversitaire } : {};
      const result = await apiService.get<{ has_access: boolean }>(`/teacher/modules/${moduleId}/access`, { params });
      return result.has_access;
    } catch (error) {
      return false;
    }
  }

  // ============ STUDENTS METHODS ============

  async getStudentsByGroup(groupeId: number): Promise<Etudiant[]> {
    return apiService.get(`/teacher/groupes/${groupeId}/etudiants`);
  }

  // ============ PRESENCE METHODS ============

  async getPresencesByGroup(groupeId: number, numeroSeance?: number): Promise<Presence[]> {
    const params = numeroSeance ? { numero_seance: numeroSeance } : {};
    return apiService.get(`/teacher/groupes/${groupeId}/presences`, { params });
  }

  async createPresence(presence: PresenceCreate): Promise<Presence> {
    return apiService.post('/teacher/presences', presence);
  }

  async updatePresence(presenceId: number, presence: PresenceUpdate): Promise<Presence> {
    return apiService.put(`/teacher/presences/${presenceId}`, presence);
  }

  // ============ NOTES METHODS ============

  async getNotesByGroup(groupeId: number, typeNote?: string, numeroSeance?: number): Promise<Note[]> {
    const params: any = {};
    if (typeNote) params.type_note = typeNote;
    if (numeroSeance) params.numero_seance = numeroSeance;
    return apiService.get(`/teacher/groupes/${groupeId}/notes`, { params });
  }

  async createNote(note: NoteCreate): Promise<Note> {
    return apiService.post('/teacher/notes', note);
  }

  async updateNote(noteId: number, note: NoteUpdate): Promise<Note> {
    return apiService.put(`/teacher/notes/${noteId}`, note);
  }

  async deleteNote(noteId: number): Promise<void> {
    return apiService.delete(`/teacher/notes/${noteId}`);
  }

  // Spreadsheet data methods
  async getModuleSpreadsheetData(moduleId: number, groupeId: number): Promise<any> {
    return apiService.get(`/teacher/module-data/${moduleId}/groupe/${groupeId}`);
  }

  async saveModuleSpreadsheetData(moduleId: number, groupeId: number, data: any): Promise<any> {
    return apiService.post(`/teacher/module-data/${moduleId}/groupe/${groupeId}/save`, data);
  }
}

export const teacherService = new TeacherService();