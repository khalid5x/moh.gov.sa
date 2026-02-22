import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Facility } from '../tenants/facility.entity';
import { Department } from '../departments/department.entity';
import { Asset } from '../assets/asset.entity';
import { User } from '../users/user.entity';
import { Ticket } from '../tickets/ticket.entity';
import { TicketLog } from '../tickets/ticket-log.entity';
import { TicketComment } from '../tickets/ticket-comment.entity';
import { Role } from '../common/constants/roles.enum';
import { Priority } from '../common/constants/priority.enum';
import { TicketStatus } from '../common/constants/ticket-status.enum';

async function seed() {
  const ds = new DataSource({
    type: 'better-sqlite3',
    database: 'hcm-tickets.db',
    entities: [Facility, Department, Asset, User, Ticket, TicketLog, TicketComment],
    synchronize: true,
  });

  await ds.initialize();
  console.log('Database connected');

  const facilityRepo = ds.getRepository(Facility);
  const deptRepo = ds.getRepository(Department);
  const assetRepo = ds.getRepository(Asset);
  const userRepo = ds.getRepository(User);
  const ticketRepo = ds.getRepository(Ticket);
  const logRepo = ds.getRepository(TicketLog);

  // Clear existing data
  await ds.query('DELETE FROM ticket_logs');
  await ds.query('DELETE FROM tickets');
  await ds.query('DELETE FROM assets');
  await ds.query('DELETE FROM users');
  await ds.query('DELETE FROM departments');
  await ds.query('DELETE FROM facilities');

  // Facilities
  const f1 = await facilityRepo.save(facilityRepo.create({ name: 'City Hospital', address: '123 Main St', isActive: true }));
  const f2 = await facilityRepo.save(facilityRepo.create({ name: 'Regional Medical Center', address: '456 Oak Ave', isActive: true }));

  // Departments per facility
  const depts1 = await Promise.all([
    deptRepo.save(deptRepo.create({ name: 'IT', facilityId: f1.id })),
    deptRepo.save(deptRepo.create({ name: 'Maintenance', facilityId: f1.id })),
    deptRepo.save(deptRepo.create({ name: 'Biomedical', facilityId: f1.id })),
  ]);
  const depts2 = await Promise.all([
    deptRepo.save(deptRepo.create({ name: 'IT', facilityId: f2.id })),
    deptRepo.save(deptRepo.create({ name: 'Maintenance', facilityId: f2.id })),
    deptRepo.save(deptRepo.create({ name: 'Biomedical', facilityId: f2.id })),
  ]);

  // Assets per facility
  await Promise.all([
    assetRepo.save(assetRepo.create({ name: 'Server Room AC', assetTag: 'AC-001', location: 'Building A', facilityId: f1.id, departmentId: depts1[0].id })),
    assetRepo.save(assetRepo.create({ name: 'MRI Machine', assetTag: 'MRI-001', location: 'Radiology Wing', facilityId: f1.id, departmentId: depts1[2].id })),
    assetRepo.save(assetRepo.create({ name: 'Elevator #1', assetTag: 'ELV-001', location: 'Main Building', facilityId: f1.id, departmentId: depts1[1].id })),
    assetRepo.save(assetRepo.create({ name: 'Network Switch', assetTag: 'NET-001', location: 'Floor 2', facilityId: f2.id, departmentId: depts2[0].id })),
    assetRepo.save(assetRepo.create({ name: 'X-Ray Machine', assetTag: 'XR-001', location: 'Imaging Dept', facilityId: f2.id, departmentId: depts2[2].id })),
  ]);

  const hashedPw = await bcrypt.hash('password123', 10);

  // Users for facility 1
  const createUser = (data: Partial<User>) => {
    const u = userRepo.create(data);
    u.password = hashedPw;
    return userRepo.save(u);
  };

  const emp1 = await createUser({ fullName: 'Alice Employee', email: 'employee@city.com', role: Role.EMPLOYEE, facilityId: f1.id, departmentId: depts1[0].id });
  const tech1 = await createUser({ fullName: 'Bob Technician', email: 'tech@city.com', role: Role.TECHNICIAN, facilityId: f1.id, departmentId: depts1[1].id });
  const itm1 = await createUser({ fullName: 'Carol IT Manager', email: 'itmanager@city.com', role: Role.IT_MANAGER, facilityId: f1.id, departmentId: depts1[0].id });
  const gm = await createUser({ fullName: 'خالد', email: 'gm@city.com', role: Role.GENERAL_MANAGER, facilityId: f1.id });

  // Users for facility 2
  await createUser({ fullName: 'Eve Employee', email: 'employee@regional.com', role: Role.EMPLOYEE, facilityId: f2.id, departmentId: depts2[0].id });
  await createUser({ fullName: 'Frank Technician', email: 'tech@regional.com', role: Role.TECHNICIAN, facilityId: f2.id, departmentId: depts2[1].id });
  await createUser({ fullName: 'Grace IT Manager', email: 'itmanager@regional.com', role: Role.IT_MANAGER, facilityId: f2.id, departmentId: depts2[0].id });

  // Sample tickets for facility 1
  const now = new Date();
  const sla4 = new Date(now.getTime() + 4 * 60 * 60 * 1000);
  const sla24 = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const sla72 = new Date(now.getTime() + 72 * 60 * 60 * 1000);

  const t1 = await ticketRepo.save(ticketRepo.create({
    title: 'Server room temperature critical',
    description: 'AC unit in server room has stopped working. Temperature rising rapidly.',
    priority: Priority.CRITICAL, status: TicketStatus.OPEN,
    facilityId: f1.id, departmentId: depts1[0].id, creatorId: emp1.id, slaDeadline: sla4,
  }));

  const t2 = await ticketRepo.save(ticketRepo.create({
    title: 'Elevator making noise',
    description: 'Elevator #1 making grinding noise during operation.',
    priority: Priority.MEDIUM, status: TicketStatus.ASSIGNED,
    facilityId: f1.id, departmentId: depts1[1].id, creatorId: emp1.id, assigneeId: tech1.id, slaDeadline: sla24,
  }));

  const t3 = await ticketRepo.save(ticketRepo.create({
    title: 'Network printer offline',
    description: 'Floor 3 network printer not responding.',
    priority: Priority.LOW, status: TicketStatus.COMPLETED,
    facilityId: f1.id, departmentId: depts1[0].id, creatorId: emp1.id, assigneeId: tech1.id,
    slaDeadline: sla72, resolvedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
  }));

  const t4 = await ticketRepo.save(ticketRepo.create({
    title: 'Water leak in lab',
    description: 'Slow water leak near Biomedical lab entrance.',
    priority: Priority.HIGH, status: TicketStatus.IN_PROGRESS,
    facilityId: f1.id, departmentId: depts1[2].id, creatorId: emp1.id, assigneeId: tech1.id,
    slaDeadline: new Date(now.getTime() + 8 * 60 * 60 * 1000),
  }));

  // Audit logs
  await Promise.all([
    logRepo.save(logRepo.create({ ticketId: t1.id, action: 'CREATED', details: 'Ticket created with priority CRITICAL', performedById: emp1.id })),
    logRepo.save(logRepo.create({ ticketId: t2.id, action: 'CREATED', details: 'Ticket created with priority MEDIUM', performedById: emp1.id })),
    logRepo.save(logRepo.create({ ticketId: t2.id, action: 'STATUS_CHANGE', details: 'Status changed to ASSIGNED, assigned to Bob Technician', performedById: itm1.id })),
    logRepo.save(logRepo.create({ ticketId: t3.id, action: 'CREATED', details: 'Ticket created with priority LOW', performedById: emp1.id })),
    logRepo.save(logRepo.create({ ticketId: t3.id, action: 'STATUS_CHANGE', details: 'Status changed to ASSIGNED', performedById: itm1.id })),
    logRepo.save(logRepo.create({ ticketId: t3.id, action: 'STATUS_CHANGE', details: 'Status changed to ACCEPTED', performedById: tech1.id })),
    logRepo.save(logRepo.create({ ticketId: t3.id, action: 'STATUS_CHANGE', details: 'Status changed to IN_PROGRESS', performedById: tech1.id })),
    logRepo.save(logRepo.create({ ticketId: t3.id, action: 'STATUS_CHANGE', details: 'Status changed to COMPLETED', performedById: tech1.id })),
    logRepo.save(logRepo.create({ ticketId: t4.id, action: 'CREATED', details: 'Ticket created with priority HIGH', performedById: emp1.id })),
    logRepo.save(logRepo.create({ ticketId: t4.id, action: 'STATUS_CHANGE', details: 'Status changed to ASSIGNED', performedById: itm1.id })),
    logRepo.save(logRepo.create({ ticketId: t4.id, action: 'STATUS_CHANGE', details: 'Status changed to ACCEPTED', performedById: tech1.id })),
    logRepo.save(logRepo.create({ ticketId: t4.id, action: 'STATUS_CHANGE', details: 'Status changed to IN_PROGRESS', performedById: tech1.id })),
  ]);

  console.log('Seed completed!');
  console.log('Login credentials (password: password123):');
  console.log('  Employee:        employee@city.com');
  console.log('  Technician:      tech@city.com');
  console.log('  IT Manager:      itmanager@city.com');
  console.log('  General Manager: gm@city.com');
  console.log('  (Facility 2):    employee@regional.com, tech@regional.com, itmanager@regional.com');

  await ds.destroy();
}

seed().catch(console.error);
