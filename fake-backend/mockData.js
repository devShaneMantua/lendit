export const roleRoutes = {
  'system-admin': '/system-admin/directory',
  'multimedia-admin': '/multimedia-admin/pending',
  'equipment-admin': '/equipment-admin/requests',
}

export const mockAdmins = [
  {
    id: 1,
    type: 'system',
    roleKey: 'system-admin',
    roleLabel: 'System Admin',
    username: 'systemadmin',
    password: '123',
    fullName: 'Main Admin',
    email: 'main.admin@evsu.edu.ph',
    requiresPasswordReset: false,
    isDeleted: false,
    createdAt: '2025-06-01T08:00:00.000Z',
  },
  {
    id: 2,
    type: 'multimedia',
    roleKey: 'multimedia-admin',
    roleLabel: 'Multimedia Admin',
    username: 'head',
    password: '123',
    fullName: 'John Doe',
    email: 'john.doe@evsu.edu.ph',
    requiresPasswordReset: false,
    isDeleted: false,
    createdAt: '2025-06-02T08:00:00.000Z',
  },
  {
    id: 3,
    type: 'equipment',
    roleKey: 'equipment-admin',
    roleLabel: 'Equipment Admin',
    username: 'member',
    password: '123',
    fullName: 'Jane Smith',
    email: 'jane.smith@evsu.edu.ph',
    requiresPasswordReset: false,
    isDeleted: false,
    createdAt: '2025-06-03T08:00:00.000Z',
  },
]

export const mockEquipment = [
  { id: 1, itemId: 'EQ1', name: 'Drone (DJI Mini 3 Pro)', type: 'photo_video_equipment', imageUrl: '', totalQuantity: 1, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 2, itemId: 'EQ2', name: 'Splitter', type: 'multimedia_accessories', imageUrl: '', totalQuantity: 1, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 3, itemId: 'EQ3', name: 'Universal Microphone', type: 'audio_equipment', imageUrl: '', totalQuantity: 2, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 4, itemId: 'EQ4', name: 'Mixer (Liver Pro L1 Video)', type: 'audio_equipment', imageUrl: '', totalQuantity: 1, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 5, itemId: 'EQ5', name: 'Camera Monitor', type: 'photo_video_equipment', imageUrl: '', totalQuantity: 2, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 6, itemId: 'EQ6', name: 'Mixer (4 Channel Live)', type: 'audio_equipment', imageUrl: '', totalQuantity: 1, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 7, itemId: 'EQ7', name: 'Lumix Camera & Batteries', type: 'photo_video_equipment', imageUrl: '', totalQuantity: 3, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 8, itemId: 'EQ8', name: 'Video Micro', type: 'audio_equipment', imageUrl: '', totalQuantity: 2, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 9, itemId: 'EQ9', name: 'Battery Charger', type: 'multimedia_accessories', imageUrl: '', totalQuantity: 2, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 10, itemId: 'EQ10', name: 'Light Stick & Batteries', type: 'light_equipment', imageUrl: '', totalQuantity: 4, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 11, itemId: 'EQ11', name: 'Flash (Speedlite YN50 IV)', type: 'photo_video_equipment', imageUrl: '', totalQuantity: 2, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 12, itemId: 'EQ12', name: 'Power Charger (Wasabi)', type: 'multimedia_accessories', imageUrl: '', totalQuantity: 2, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 13, itemId: 'EQ13', name: 'Gimbal (Zhiyun Crane M2)', type: 'photo_video_equipment', imageUrl: '', totalQuantity: 1, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 14, itemId: 'EQ14', name: 'Mixer (Kevler)', type: 'audio_equipment', imageUrl: '', totalQuantity: 1, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 15, itemId: 'EQ15', name: 'Rhode Wireless Mic', type: 'audio_equipment', imageUrl: '', totalQuantity: 2, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 16, itemId: 'EQ16', name: 'Canon Camera & Battery', type: 'photo_video_equipment', imageUrl: '', totalQuantity: 1, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 17, itemId: 'EQ17', name: 'Wireless Mic', type: 'audio_equipment', imageUrl: '', totalQuantity: 0, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 18, itemId: 'EQ18', name: 'Small Wire (HDMI)', type: 'multimedia_accessories', imageUrl: '', totalQuantity: 1, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 19, itemId: 'EQ19', name: 'Extra Microphone', type: 'audio_equipment', imageUrl: '', totalQuantity: 0, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 20, itemId: 'EQ20', name: 'Reflector', type: 'multimedia_accessories', imageUrl: '', totalQuantity: 2, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 21, itemId: 'EQ21', name: 'Switching Adaptor/Power Supply', type: 'multimedia_accessories', imageUrl: '', totalQuantity: 6, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 22, itemId: 'EQ22', name: 'Mono-Tripod', type: 'multimedia_accessories', imageUrl: '', totalQuantity: 1, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 23, itemId: 'EQ23', name: 'Monopod', type: 'multimedia_accessories', imageUrl: '', totalQuantity: 2, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 24, itemId: 'EQ24', name: 'Tripod', type: 'multimedia_accessories', imageUrl: '', totalQuantity: 2, isDeleted: false, createdAt: new Date().toISOString() },
  { id: 25, itemId: 'EQ25', name: 'JBL Wireless Mic (Set)', type: 'audio_equipment', imageUrl: '', totalQuantity: 1, isDeleted: false, createdAt: new Date().toISOString() },
]

export const mockRequests = [
  { id: 1, requestId: 'REQ-1001', requiresPersonnel: false, applicantName: 'John Doe', applicantIdNumber: '2023-12345', applicantCourseSection: 'BSIT-3A', applicantEmail: 'john.doe@evsu.edu.ph', applicantInstructorName: 'Prof. Morales', reason: 'Outdoor seminar for First Year Orientation', startAt: '2025-10-10T08:00:00.000Z', endAt: '2025-10-10T12:00:00.000Z', status: 'approved', assignedPersonnel: 'Bertulfo Reyes, Pol Santiago', completionRemarks: '', processedByAdminId: 2, processedAt: '2025-10-09T10:30:00.000Z', completedByAdminId: null, completedAt: null, createdAt: '2025-10-08T08:00:00.000Z', equipmentItems: [{ equipmentId: 2, quantity: 1 }, { equipmentId: 7, quantity: 1 }] },
  { id: 2, requestId: 'REQ-1002', requiresPersonnel: true, applicantName: 'Maria Santos', applicantIdNumber: '2023-12346', applicantCourseSection: 'BSCS-2B', applicantEmail: 'maria.santos@evsu.edu.ph', applicantInstructorName: 'Prof. Santos', reason: 'Audio support for thesis defense', startAt: '2025-10-11T09:00:00.000Z', endAt: '2025-10-11T16:00:00.000Z', status: 'pending', assignedPersonnel: '', completionRemarks: '', processedByAdminId: null, processedAt: null, completedByAdminId: null, completedAt: null, createdAt: '2025-10-09T08:00:00.000Z', equipmentItems: [{ equipmentId: 2, quantity: 1 }, { equipmentId: 3, quantity: 2 }] },
  { id: 3, requestId: 'REQ-1003', requiresPersonnel: false, applicantName: 'Carlo Reyes', applicantIdNumber: '2023-12347', applicantCourseSection: 'BSIT-4A', applicantEmail: 'carlo.reyes@evsu.edu.ph', applicantInstructorName: '', reason: 'Campus media coverage', startAt: '2025-10-12T10:00:00.000Z', endAt: '2025-10-12T14:00:00.000Z', status: 'rejected', assignedPersonnel: '', completionRemarks: '', processedByAdminId: 2, processedAt: '2025-10-11T11:00:00.000Z', completedByAdminId: null, completedAt: null, createdAt: '2025-10-10T09:30:00.000Z', equipmentItems: [{ equipmentId: 1, quantity: 1 }, { equipmentId: 4, quantity: 1 }] },
  { id: 4, requestId: 'REQ-1004', requiresPersonnel: false, applicantName: 'Ana Cruz', applicantIdNumber: '2023-12348', applicantCourseSection: 'BSEd-2A', applicantEmail: 'ana.cruz@evsu.edu.ph', applicantInstructorName: 'Prof. Diaz', reason: 'Lecture demonstration', startAt: '2025-10-13T13:00:00.000Z', endAt: '2025-10-13T16:00:00.000Z', status: 'completed', assignedPersonnel: 'Drew Santos', completionRemarks: 'Returned in good condition.', processedByAdminId: 3, processedAt: '2025-10-12T10:00:00.000Z', completedByAdminId: 3, completedAt: '2025-10-13T17:00:00.000Z', createdAt: '2025-10-11T09:30:00.000Z', equipmentItems: [{ equipmentId: 6, quantity: 1 }] },
  { id: 5, requestId: 'REQ-1005', requiresPersonnel: true, applicantName: 'Mark Lim', applicantIdNumber: '2023-12349', applicantCourseSection: 'BSIT-1B', applicantEmail: 'mark.lim@evsu.edu.ph', applicantInstructorName: 'Prof. Velasco', reason: 'Student organization webinar', startAt: '2025-10-14T08:00:00.000Z', endAt: '2025-10-14T11:00:00.000Z', status: 'pending', assignedPersonnel: '', completionRemarks: '', processedByAdminId: null, processedAt: null, completedByAdminId: null, completedAt: null, createdAt: '2025-10-12T07:30:00.000Z', equipmentItems: [{ equipmentId: 5, quantity: 1 }, { equipmentId: 7, quantity: 1 }] },
  { id: 6, requestId: 'REQ-1006', requiresPersonnel: false, applicantName: 'Jessa Flores', applicantIdNumber: '2023-12350', applicantCourseSection: 'BSCS-3A', applicantEmail: 'jessa.flores@evsu.edu.ph', applicantInstructorName: '', reason: 'Class documentation', startAt: '2025-10-15T09:00:00.000Z', endAt: '2025-10-15T13:00:00.000Z', status: 'approved', assignedPersonnel: 'Bertulfo Reyes', completionRemarks: '', processedByAdminId: 2, processedAt: '2025-10-14T10:00:00.000Z', completedByAdminId: null, completedAt: null, createdAt: '2025-10-12T11:00:00.000Z', equipmentItems: [{ equipmentId: 1, quantity: 1 }] },
  { id: 7, requestId: 'REQ-1007', requiresPersonnel: false, applicantName: 'Ramon Dela Cruz', applicantIdNumber: '2023-12351', applicantCourseSection: 'BSIT-4B', applicantEmail: 'ramon.delacruz@evsu.edu.ph', applicantInstructorName: 'Prof. Yabut', reason: 'Faculty seminar livestream', startAt: '2025-10-16T07:00:00.000Z', endAt: '2025-10-16T16:00:00.000Z', status: 'rejected', assignedPersonnel: '', completionRemarks: '', processedByAdminId: 2, processedAt: '2025-10-15T10:00:00.000Z', completedByAdminId: null, completedAt: null, createdAt: '2025-10-13T07:00:00.000Z', equipmentItems: [{ equipmentId: 4, quantity: 2 }, { equipmentId: 3, quantity: 1 }] },
  { id: 8, requestId: 'REQ-1008', requiresPersonnel: true, applicantName: 'Leah Navarro', applicantIdNumber: '2023-12352', applicantCourseSection: 'BSIT-2A', applicantEmail: 'leah.navarro@evsu.edu.ph', applicantInstructorName: 'Prof. Alcantara', reason: 'Sound system for outreach program', startAt: '2025-10-17T08:00:00.000Z', endAt: '2025-10-17T15:00:00.000Z', status: 'pending', assignedPersonnel: '', completionRemarks: '', processedByAdminId: null, processedAt: null, completedByAdminId: null, completedAt: null, createdAt: '2025-10-14T09:30:00.000Z', equipmentItems: [{ equipmentId: 3, quantity: 2 }, { equipmentId: 7, quantity: 1 }] },
  { id: 9, requestId: 'REQ-1009', requiresPersonnel: false, applicantName: 'Jared Ong', applicantIdNumber: '2023-12353', applicantCourseSection: 'BSCS-1A', applicantEmail: 'jared.ong@evsu.edu.ph', applicantInstructorName: 'Prof. Enriquez', reason: 'Recording for org promo video', startAt: '2025-10-18T10:00:00.000Z', endAt: '2025-10-18T13:00:00.000Z', status: 'approved', assignedPersonnel: 'Drew Santos', completionRemarks: '', processedByAdminId: 3, processedAt: '2025-10-17T12:00:00.000Z', completedByAdminId: null, completedAt: null, createdAt: '2025-10-15T10:15:00.000Z', equipmentItems: [{ equipmentId: 1, quantity: 1 }, { equipmentId: 2, quantity: 1 }] },
  { id: 10, requestId: 'REQ-1010', requiresPersonnel: false, applicantName: 'Nina Lopez', applicantIdNumber: '2023-12354', applicantCourseSection: 'BSEd-1A', applicantEmail: 'nina.lopez@evsu.edu.ph', applicantInstructorName: '', reason: 'Lecture support equipment', startAt: '2025-10-19T09:30:00.000Z', endAt: '2025-10-19T11:30:00.000Z', status: 'pending', assignedPersonnel: '', completionRemarks: '', processedByAdminId: null, processedAt: null, completedByAdminId: null, completedAt: null, createdAt: '2025-10-16T08:30:00.000Z', equipmentItems: [{ equipmentId: 6, quantity: 1 }] },
  { id: 11, requestId: 'REQ-1011', requiresPersonnel: true, applicantName: 'Paul Tan', applicantIdNumber: '2023-12355', applicantCourseSection: 'BSIT-2B', applicantEmail: 'paul.tan@evsu.edu.ph', applicantInstructorName: 'Prof. Ramos', reason: 'Campus podcast recording', startAt: '2025-10-20T08:30:00.000Z', endAt: '2025-10-20T12:30:00.000Z', status: 'approved', assignedPersonnel: 'Bertulfo Reyes, Pol Santiago', completionRemarks: '', processedByAdminId: 2, processedAt: '2025-10-19T10:00:00.000Z', completedByAdminId: null, completedAt: null, createdAt: '2025-10-17T09:00:00.000Z', equipmentItems: [{ equipmentId: 2, quantity: 2 }, { equipmentId: 3, quantity: 1 }] },
  { id: 12, requestId: 'REQ-1012', requiresPersonnel: false, applicantName: 'Ella Garcia', applicantIdNumber: '2023-12356', applicantCourseSection: 'BSCS-4A', applicantEmail: 'ella.garcia@evsu.edu.ph', applicantInstructorName: 'Prof. Luna', reason: 'End-of-semester presentation', startAt: '2025-10-20T13:00:00.000Z', endAt: '2025-10-20T17:00:00.000Z', status: 'pending', assignedPersonnel: '', completionRemarks: '', processedByAdminId: null, processedAt: null, completedByAdminId: null, completedAt: null, createdAt: '2025-10-18T08:45:00.000Z', equipmentItems: [{ equipmentId: 5, quantity: 1 }, { equipmentId: 8, quantity: 1 }] },
]

export const mockAppConfig = {
  tempPasswordNotice: 'The system admin can issue temporary passwords and force a password reset on next login.',
}

export const mockCourses = [
  'BSIT-1A', 'BSIT-1B', 'BSIT-2A', 'BSIT-2B',
  'BSIT-3A', 'BSIT-3B', 'BSIT-4A', 'BSIT-4B',
  'BSCS-1A', 'BSCS-2A', 'BSCS-3A', 'BSCS-4A',
  'BSEd-1A', 'BSEd-2A', 'Faculty', 'Other',
]

export const mockAuditLogs = [
  { id: 1, timestamp: '2025-06-01T09:00:00.000Z', userId: 1, action: 'system.seed', details: 'Initial seed of mock data' },
]