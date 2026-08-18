import { apiService } from './api';
import type {
  Filiere, FiliereCreate, FiliereUpdate,
  Semestre, SemestreCreate, SemestreUpdate,
  Module, ModuleCreate, ModuleUpdate,
  User, UserCreate, UserUpdate, TeacherModule, TeacherModuleCreate,
  Groupe, GroupeCreate, GroupeUpdate,
  Etudiant, EtudiantCreate, EtudiantUpdate,
  Presence, PresenceCreate, PresenceUpdate,
  Note, NoteCreate, NoteUpdate
} from '../types/api';

class AdminService {
  // Filière Management
  async getFilieres(): Promise<Filiere[]> {
    return apiService.get<Filiere[]>('/admin/filieres');
  }

  async createFiliere(filiere: FiliereCreate): Promise<Filiere> {
    return apiService.post<Filiere>('/admin/filieres', filiere);
  }

  async getFiliere(id: number): Promise<Filiere> {
    return apiService.get<Filiere>(`/admin/filieres/${id}`);
  }

  async updateFiliere(id: number, filiere: FiliereUpdate): Promise<Filiere> {
    return apiService.put<Filiere>(`/admin/filieres/${id}`, filiere);
  }

  async deleteFiliere(id: number): Promise<void> {
    return apiService.delete(`/admin/filieres/${id}`);
  }

  // Semestre Management
  async getSemestres(filiereId?: number): Promise<Semestre[]> {
    const params = filiereId ? { filiere_id: filiereId } : {};
    return apiService.get<Semestre[]>('/admin/semestres', { params });
  }

  async createSemestre(semestre: SemestreCreate): Promise<Semestre> {
    return apiService.post<Semestre>('/admin/semestres', semestre);
  }

  async getSemestre(id: number): Promise<Semestre> {
    return apiService.get<Semestre>(`/admin/semestres/${id}`);
  }

  async updateSemestre(id: number, semestre: SemestreUpdate): Promise<Semestre> {
    return apiService.put<Semestre>(`/admin/semestres/${id}`, semestre);
  }

  async deleteSemestre(id: number): Promise<void> {
    return apiService.delete(`/admin/semestres/${id}`);
  }

  // Module Management
  async getModules(semestreId?: number, filiereId?: number): Promise<Module[]> {
    const params: any = {};
    if (semestreId) params.semestre_id = semestreId;
    if (filiereId) params.filiere_id = filiereId;
    return apiService.get<Module[]>('/admin/modules', { params });
  }

  async createModule(module: ModuleCreate): Promise<Module> {
    return apiService.post<Module>('/admin/modules', module);
  }

  async getModule(id: number): Promise<Module> {
    return apiService.get<Module>(`/admin/modules/${id}`);
  }

  async updateModule(id: number, module: ModuleUpdate): Promise<Module> {
    return apiService.put<Module>(`/admin/modules/${id}`, module);
  }

  async deleteModule(id: number): Promise<void> {
    return apiService.delete(`/admin/modules/${id}`);
  }

  // Dashboard Stats
  async getDashboardStats() {
    return apiService.get('/admin/dashboard');
  }

  // User Management
  async getUsers(): Promise<User[]> {
    return apiService.get<User[]>('/admin/users');
  }

  async createUser(user: UserCreate): Promise<User> {
    return apiService.post<User>('/admin/users', user);
  }

  async getUser(id: number): Promise<User> {
    return apiService.get<User>(`/admin/users/${id}`);
  }

  async updateUser(id: number, user: UserUpdate): Promise<User> {
    return apiService.put<User>(`/admin/users/${id}`, user);
  }

  async deleteUser(id: number): Promise<void> {
    return apiService.delete(`/admin/users/${id}`);
  }

  // Teacher Management
  async getTeachers(): Promise<User[]> {
    return apiService.get<User[]>('/admin/teachers');
  }

  // Teacher-Module Assignment Management
  async getTeacherModuleAssignments(): Promise<TeacherModule[]> {
    return apiService.get<TeacherModule[]>('/admin/teacher-modules');
  }

  async assignTeacherToModule(assignment: TeacherModuleCreate): Promise<TeacherModule> {
    return apiService.post<TeacherModule>('/admin/teacher-modules', assignment);
  }

  async unassignTeacherFromModule(assignmentId: number): Promise<void> {
    return apiService.delete(`/admin/teacher-modules/${assignmentId}`);
  }

  // Groups Management
  async getGroupes(semestreId?: number, filiereId?: number, anneeUniversitaire?: string): Promise<Groupe[]> {
    const params: any = {};
    if (semestreId) params.semestre_id = semestreId;
    if (filiereId) params.filiere_id = filiereId;
    if (anneeUniversitaire) params.annee_universitaire = anneeUniversitaire;
    return apiService.get<Groupe[]>('/admin/groupes', { params });
  }

  async createGroupe(groupe: GroupeCreate): Promise<Groupe> {
    return apiService.post<Groupe>('/admin/groupes', groupe);
  }

  async getGroupe(id: number): Promise<Groupe> {
    return apiService.get<Groupe>(`/admin/groupes/${id}`);
  }

  async updateGroupe(id: number, groupe: GroupeUpdate): Promise<Groupe> {
    return apiService.put<Groupe>(`/admin/groupes/${id}`, groupe);
  }

  async deleteGroupe(id: number): Promise<void> {
    return apiService.delete(`/admin/groupes/${id}`);
  }

  // Students Management
  async getEtudiants(groupeId?: number): Promise<Etudiant[]> {
    const params = groupeId ? { groupe_id: groupeId } : {};
    return apiService.get<Etudiant[]>('/admin/etudiants', { params });
  }

  async createEtudiant(etudiant: EtudiantCreate): Promise<Etudiant> {
    return apiService.post<Etudiant>('/admin/etudiants', etudiant);
  }

  async getEtudiant(id: number): Promise<Etudiant> {
    return apiService.get<Etudiant>(`/admin/etudiants/${id}`);
  }

  async updateEtudiant(id: number, etudiant: EtudiantUpdate): Promise<Etudiant> {
    return apiService.put<Etudiant>(`/admin/etudiants/${id}`, etudiant);
  }

  async deleteEtudiant(id: number): Promise<void> {
    return apiService.delete(`/admin/etudiants/${id}`);
  }

  async uploadStudentsExcel(groupeId: number, file: File): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);

    return apiService.post<any>(`/admin/etudiants/upload-excel?groupe_id=${groupeId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  }

  async confirmStudentsUpload(studentsData: EtudiantCreate[]): Promise<any> {
    return apiService.post<any>('/admin/etudiants/confirm-upload', studentsData);
  }

  // Navigation endpoints for admin - similar to teacher but for all data
  async getFilieresForNavigation(): Promise<Filiere[]> {
    return apiService.get<Filiere[]>('/admin/navigation/filieres');
  }

  async getSemestresByFiliereForNavigation(filiereId: number): Promise<Semestre[]> {
    return apiService.get<Semestre[]>(`/admin/navigation/semestres/${filiereId}`);
  }

  async getModulesBySemestreForNavigation(semestreId: number): Promise<Module[]> {
    return apiService.get<Module[]>(`/admin/navigation/modules/${semestreId}`);
  }

  async getGroupesByModuleForNavigation(moduleId: number): Promise<Groupe[]> {
    return apiService.get<Groupe[]>(`/admin/navigation/groupes/${moduleId}`);
  }

  // Presence Management for Admin
  async getPresencesByModuleAndGroup(moduleId: number, groupeId: number): Promise<Presence[]> {
    return apiService.get<Presence[]>(`/admin/presences/module/${moduleId}/groupe/${groupeId}`);
  }


  // Notes Management for Admin
  async getNotesByModuleAndGroup(moduleId: number, groupeId: number): Promise<Note[]> {
    return apiService.get<Note[]>(`/admin/notes/module/${moduleId}/groupe/${groupeId}`);
  }

  // Statistics for Admin
  async getModuleGroupStatistics(moduleId: number, groupeId: number): Promise<{
    students_count: number;
    seances_count: number;
    notes_count: number;
    attendance_rate: number;
  }> {
    return apiService.get(`/admin/statistics/module/${moduleId}/groupe/${groupeId}`);
  }

  // Spreadsheet methods for admin (same as teacher but with admin access)
  async getSemestresByFiliere(filiereId: number): Promise<Semestre[]> {
    return apiService.get<Semestre[]>(`/admin/filieres/${filiereId}/semestres`);
  }

  async getModulesBySemestre(semestreId: number): Promise<Module[]> {
    return apiService.get<Module[]>(`/admin/semestres/${semestreId}/modules`);
  }

  async getGroupesByModule(moduleId: number): Promise<Groupe[]> {
    return apiService.get<Groupe[]>(`/admin/modules/${moduleId}/groupes`);
  }

  async getModuleSpreadsheetData(moduleId: number, groupeId: number): Promise<any> {
    return apiService.get(`/admin/module-data/${moduleId}/groupe/${groupeId}`);
  }

  async saveModuleSpreadsheetData(moduleId: number, groupeId: number, data: any): Promise<any> {
    return apiService.post(`/admin/module-data/${moduleId}/groupe/${groupeId}/save`, data);
  }

  // Student Profile
  async getStudentProfile(etudiantId: number): Promise<any> {
    return apiService.get(`/admin/etudiants/${etudiantId}/profile`);
  }
}

export const adminService = new AdminService();