
export enum TicketStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED'
}

export enum TicketPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export type UserRole = 'ADMIN' | 'USER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  isActive?: boolean; // Campo para controlar se o usuário está ativo ou bloqueado
  sector?: string;
}

export interface Ticket {
  id: string;
  ticketNumber: number; // ID Sequencial (1, 2, 3...)
  title: string;
  description: string;
  requester: string;
  requesterId: string;
  priority: TicketPriority;
  status: TicketStatus;
  category: string;
  createdAt: Date;
  updatedAt?: Date; // Última atualização
  resolvedAt?: Date; // Data de resolução
  attachments?: string[]; // URLs dos arquivos anexados
  scheduledDate?: Date; // Data agendada para atendimento
  resolution?: string; // Texto da resolução do chamado
  csatRating?: 1 | 2 | 3; // 1=ruim, 2=regular, 3=ótimo
  sector?: string;
}

export interface Comment {
  id: string;
  ticketId: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  content: string;
  createdAt: Date;
  attachments?: string[];
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  isRead: boolean;
  ticketId?: string;
  createdAt: Date;
}

export interface AuditLog {
  id: string;
  ticketId: string;
  ticketNumber?: number; // Para exibição nos logs
  actorId: string;
  actorName?: string;
  action: string; // 'CREATED' | 'STATUS_CHANGE' | 'EDITED'
  details?: string;
  createdAt: Date;
}

export interface ITicketStats {
  total: number;
  open: number;
  critical: number;
  resolved: number;
}

export type ViewState = 'DASHBOARD' | 'CREATE_TICKET' | 'TICKET_DETAIL' | 'MY_TICKETS' | 'ALL_TICKETS' | 'USERS' | 'EDIT_TICKET' | 'NOTIFICATIONS' | 'AGENDA' | 'KNOWLEDGE_BASE' | 'KIOSK' | 'RECURRING' | 'ESCALATION' | 'AUDIT_LOG' | 'ORCAMENTOS' | 'INVENTARIO';

export interface Equipamento {
  id: string;
  nome: string;
  categoria: 'CELULAR' | 'NOTEBOOK' | 'OUTRO';
  marca?: string;
  modelo?: string;
  numero_serie?: string;
  patrimonio?: string;
  status: 'ATIVO' | 'INATIVO' | 'MANUTENCAO' | 'DESCARTADO';
  responsavel_nome?: string;
  setor?: string;
  data_aquisicao?: string;
  observacao?: string;
  created_at?: string;
  updated_at?: string;
}

export interface OrcamentoRequest {
  id: string;
  cliente: string;
  tipo_solicitacao: 'Orçamento' | 'Amostra';
  prioridade: 'Crítico' | 'Normal';
  observacao?: string;
  status_produto: 'NOVO' | 'RECORRENTE';
  arquivos?: string[];
  status: 'PENDENTE' | 'EM_ANDAMENTO' | 'CONCLUIDO' | 'CANCELADO';
  finalizado: boolean;
  numero_ov?: string;       // Número do OV ou PD no ERP
  requester_id: string;
  requester_name: string;
  created_at: string;
  updated_at?: string;
}
