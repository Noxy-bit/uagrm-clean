import assert from 'node:assert/strict'
import test from 'node:test'

import {
  canEditResolutionNote,
  canManageAdminUsers,
  canResolveReports,
  statusRequiresResolutionNote
} from '../src/modules/admin/lib/catalogs'
import {
  hasRequiredResolutionNote,
  isTransitionAllowed,
  normalizeZone
} from '../src/modules/admin/lib/validation'
import {
  canAccessFaculty,
  canAssignFaculty,
  canClearFacultyAssignment,
  canManageFacultyAssignments,
  hasGlobalScope
} from '../src/modules/admin/lib/scope'

const superadmin = { role: 'superadmin', faculty_scope: 'ALL' }
const globalAutoridad = { role: 'autoridad', faculty_scope: 'ALL' }
const scopedAutoridad = { role: 'autoridad', faculty_scope: 'FICCT' }
const globalOperador = { role: 'operador', faculty_scope: null }
const scopedOperador = { role: 'operador', faculty_scope: 'FICCT' }

test('access-management permission matrix is superadmin-only', () => {
  assert.equal(canManageAdminUsers('superadmin'), true)
  assert.equal(canManageAdminUsers('autoridad'), false)
  assert.equal(canManageAdminUsers('operador'), false)
})

test('resolution permission matrix excludes operador', () => {
  assert.equal(canResolveReports('superadmin'), true)
  assert.equal(canResolveReports('autoridad'), true)
  assert.equal(canResolveReports('operador'), false)
  assert.equal(statusRequiresResolutionNote('resolved'), true)
  assert.equal(statusRequiresResolutionNote('rejected'), true)
  assert.equal(statusRequiresResolutionNote('in_review'), false)
})

test('faculty visibility scope matrix matches the admin API contract', () => {
  assert.equal(hasGlobalScope(superadmin), true)
  assert.equal(hasGlobalScope(globalAutoridad), true)
  assert.equal(hasGlobalScope(globalOperador), true)
  assert.equal(hasGlobalScope(scopedAutoridad), false)

  assert.equal(canAccessFaculty(superadmin, null), true)
  assert.equal(canAccessFaculty(globalAutoridad, 'FCET'), true)
  assert.equal(canAccessFaculty(scopedAutoridad, 'FICCT'), true)
  assert.equal(canAccessFaculty(scopedAutoridad, 'FCET'), false)
  assert.equal(canAccessFaculty(scopedAutoridad, null), false)
  assert.equal(canAccessFaculty(scopedOperador, 'FICCT'), true)
  assert.equal(canAccessFaculty(scopedOperador, 'FCET'), false)
})

test('faculty assignment matrix prevents operador privilege escalation', () => {
  assert.equal(canManageFacultyAssignments(superadmin), true)
  assert.equal(canAssignFaculty(superadmin, 'FCET'), true)
  assert.equal(canClearFacultyAssignment(superadmin), true)

  assert.equal(canManageFacultyAssignments(scopedAutoridad), true)
  assert.equal(canAssignFaculty(scopedAutoridad, 'FICCT'), true)
  assert.equal(canAssignFaculty(scopedAutoridad, 'FCET'), false)
  assert.equal(canClearFacultyAssignment(scopedAutoridad), false)

  assert.equal(canManageFacultyAssignments(globalAutoridad), false)
  assert.equal(canAssignFaculty(globalAutoridad, 'FICCT'), false)
  assert.equal(canClearFacultyAssignment(globalAutoridad), false)

  assert.equal(canManageFacultyAssignments(scopedOperador), false)
  assert.equal(canAssignFaculty(scopedOperador, 'FICCT'), false)
  assert.equal(canAssignFaculty(scopedOperador, 'FCET'), false)
  assert.equal(canClearFacultyAssignment(scopedOperador), false)

  assert.equal(canManageFacultyAssignments(globalOperador), false)
  assert.equal(canAssignFaculty(globalOperador, 'FICCT'), false)
  assert.equal(canClearFacultyAssignment(globalOperador), false)
})

test('closed reports must always retain a non-empty resolution note', () => {
  assert.equal(hasRequiredResolutionNote('resolved', 'Reparado por mantenimiento.'), true)
  assert.equal(hasRequiredResolutionNote('rejected', 'Reporte duplicado.'), true)
  assert.equal(hasRequiredResolutionNote('resolved', ''), false)
  assert.equal(hasRequiredResolutionNote('resolved', '   '), false)
  assert.equal(hasRequiredResolutionNote('rejected', null), false)
  assert.equal(hasRequiredResolutionNote('in_review', null), true)
  assert.equal(hasRequiredResolutionNote('pending', null), true)
})

test('operators may reopen tickets for review but may not edit a closed ticket note', () => {
  assert.equal(isTransitionAllowed('resolved', 'in_review'), true)
  assert.equal(isTransitionAllowed('resolved', 'rejected'), false)
  assert.equal(isTransitionAllowed('rejected', 'pending'), false)
  assert.equal(canEditResolutionNote('operador', 'in_review'), true)
  assert.equal(canEditResolutionNote('operador', 'resolved'), false)
  assert.equal(canEditResolutionNote('operador', 'rejected'), false)
  assert.equal(canEditResolutionNote('autoridad', 'resolved'), true)
  assert.equal(canEditResolutionNote('superadmin', 'rejected'), true)
})

test('zone normalization preserves valid labels and permits clearing the optional zone', () => {
  assert.equal(normalizeZone('  Módulo 236 — FICCT  '), 'Módulo 236 — FICCT')
  assert.equal(normalizeZone(''), null)
  assert.equal(normalizeZone('   '), null)
  assert.equal(normalizeZone(null), null)
  assert.equal(normalizeZone('x'.repeat(81)), undefined)
  assert.equal(normalizeZone(42), undefined)
})
