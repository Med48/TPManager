export interface Filiere {
  id: number;
  nom: string;
  code: string;
  description?: string;
  responsable?: string;
  departement?: string;
  niveau_diplome?: string;
  duree_formation?: number;
  created_at: string;
  updated_at?: string;
}

export interface FiliereCreate {
  nom: string;
  code: string;
  description?: string;
  responsable?: string;
  departement?: string;
  niveau_diplome?: string;
  duree_formation?: number;
}

export interface FiliereUpdate {
  nom?: string;
  code?: string;
  description?: string;
  responsable?: string;
  departement?: string;
  niveau_diplome?: string;
  duree_formation?: number;
}

export interface Semestre {
  id: number;
  nom: string;
  numero: number;
  filiere_id: number;
  credits_total?: number;
  duree_semaines?: number;
  created_at: string;
  updated_at?: string;
}

export interface SemestreCreate {
  nom: string;
  numero: number;
  filiere_id: number;
  credits_total?: number;
  duree_semaines?: number;
}

export interface SemestreUpdate {
  nom?: string;
  numero?: number;
  filiere_id?: number;
  credits_total?: number;
  duree_semaines?: number;
}

export interface Module {
  id: number;
  nom: string;
  code: string;
  semestre_id: number;
  filiere_id: number;
  nombre_seances_tp: number;
  credits?: number;
  coefficient?: number;
  objectifs?: string;
  created_at: string;
  updated_at?: string;
}

export interface ModuleCreate {
  nom: string;
  code: string;
  semestre_id: number;
  filiere_id: number;
  nombre_seances_tp: number;
  credits?: number;
  coefficient?: number;
  objectifs?: string;
}

export interface ModuleUpdate {
  nom?: string;
  code?: string;
  semestre_id?: number;
  filiere_id?: number;
  nombre_seances_tp?: number;
  credits?: number;
  coefficient?: number;
  objectifs?: string;
}

export interface Groupe {
  id: number;
  nom: string;
  code?: string;
  semestre_ids: number[];
  enseignant_responsable_id?: number;
  capacite_max?: number;
  salle_principale?: string;
  annee_universitaire: string;
  nombre_etudiants?: number;
  created_at: string;
  updated_at?: string;
}

export interface GroupeCreate {
  nom: string;
  code?: string;
  semestre_ids: number[];
  enseignant_responsable_id?: number;
  capacite_max?: number;
  salle_principale?: string;
  annee_universitaire: string;
}

export interface GroupeUpdate {
  nom?: string;
  code?: string;
  semestre_ids?: number[];
  enseignant_responsable_id?: number;
  capacite_max?: number;
  salle_principale?: string;
  annee_universitaire?: string;
}

export interface Etudiant {
  id: number;
  nom: string;
  prenom: string;
  numero_apogee: string;
  groupe_id: number;
  email?: string;
  telephone?: string;
  date_naissance?: string;
  adresse?: string;
  contact_urgence?: string;
  photo_url?: string;
  statut_etudiant?: string;
  created_at: string;
  updated_at?: string;
}

export interface EtudiantCreate {
  nom: string;
  prenom: string;
  numero_apogee: string;
  groupe_id: number;
  email?: string;
  telephone?: string;
  date_naissance?: string;
  adresse?: string;
  contact_urgence?: string;
  photo_url?: string;
  statut_etudiant?: string;
}

export interface EtudiantUpdate {
  nom?: string;
  prenom?: string;
  numero_apogee?: string;
  groupe_id?: number;
  email?: string;
  telephone?: string;
  date_naissance?: string;
  adresse?: string;
  contact_urgence?: string;
  photo_url?: string;
  statut_etudiant?: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  is_admin: boolean;
  is_active: boolean;
  department?: string;
  speciality?: string;
  created_at: string;
  updated_at?: string;
  // Computed fields
  role: string;
  nom: string;
  prenom: string;
}

export interface UserCreate {
  username: string;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string;
  is_admin?: boolean;
  is_active?: boolean;
  department?: string;
  speciality?: string;
}

export interface UserUpdate {
  username?: string;
  email?: string;
  password?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  is_admin?: boolean;
  is_active?: boolean;
  department?: string;
  speciality?: string;
}

export interface TeacherModule {
  id: number;
  user_id: number;
  module_id: number;
  annee_universitaire: string;
  created_at: string;
}

export interface TeacherModuleCreate {
  user_id: number;
  module_id: number;
  annee_universitaire: string;
}

export interface Presence {
  id: number;
  etudiant_id: number;
  groupe_id: number;
  numero_seance: number;
  date_seance: string;
  present: boolean;
  retard: boolean;
  retard_minutes: number;
  absence_justifiee: boolean;
  motif_absence?: string;
  rattrapage_effectue: boolean;
  date_rattrapage?: string;
  created_at: string;
  updated_at?: string;
}

export interface PresenceCreate {
  etudiant_id: number;
  groupe_id: number;
  numero_seance: number;
  date_seance: string;
  present?: boolean;
  retard?: boolean;
  retard_minutes?: number;
  absence_justifiee?: boolean;
  motif_absence?: string;
  rattrapage_effectue?: boolean;
  date_rattrapage?: string;
}

export interface PresenceUpdate {
  etudiant_id?: number;
  groupe_id?: number;
  numero_seance?: number;
  date_seance?: string;
  present?: boolean;
  retard?: boolean;
  retard_minutes?: number;
  absence_justifiee?: boolean;
  motif_absence?: string;
  rattrapage_effectue?: boolean;
  date_rattrapage?: string;
}

export interface Note {
  id: number;
  etudiant_id: number;
  groupe_id: number;
  type_note: string;
  numero_seance?: number;
  note: number;
  note_sur: number;
  date_evaluation: string;
  is_validated: boolean;
  commentaires?: string;
  competences_evaluees?: string;
  created_at: string;
  updated_at?: string;
}

export interface NoteCreate {
  etudiant_id: number;
  groupe_id: number;
  type_note: string;
  numero_seance?: number;
  note: number;
  note_sur?: number;
  date_evaluation: string;
  is_validated?: boolean;
  commentaires?: string;
  competences_evaluees?: string;
}

export interface NoteUpdate {
  etudiant_id?: number;
  groupe_id?: number;
  type_note?: string;
  numero_seance?: number;
  note?: number;
  note_sur?: number;
  date_evaluation?: string;
  is_validated?: boolean;
  commentaires?: string;
  competences_evaluees?: string;
}

export interface NavigationData {
  filieres: Filiere[];
  semestres: Semestre[];
  modules: Module[];
  groupes: Groupe[];
}