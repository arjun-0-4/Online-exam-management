import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { StudentRecord } from '../../types/exam';
import { DEPARTMENTS } from '../../data/mockData';
import { generateId } from '../../services/examService';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { StatusBadge } from '../../components/common/StatusBadge';

interface StudentManagementProps {
  students: StudentRecord[];
  autoOpenCreate?: boolean;
  onAutoOpenHandled?: () => void;
  onAddStudent: (student: StudentRecord) => void;
  onUpdateStudent: (student: StudentRecord) => void;
  onDeleteStudent: (id: string) => void;
}

const EMPTY_FORM: Omit<StudentRecord, 'examsTaken' | 'avgScore'> = {
  id: '',
  name: '',
  email: '',
  department: DEPARTMENTS[0],
  year: 'II Year',
  semester: 'Semester IV',
  status: 'Active',
};

export function StudentManagement({
  students,
  autoOpenCreate = false,
  onAutoOpenHandled,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
}: StudentManagementProps) {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [sortBy, setSortBy] = useState<'name' | 'id' | 'score-desc' | 'score-asc'>('name');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<StudentRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = students.filter((s) => {
      const matchesDept = deptFilter === 'All' || s.department === deptFilter;
      const matchesStatus = statusFilter === 'All' || s.status === statusFilter;
      const matchesQuery =
        !q ||
        s.id.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q);
      return matchesDept && matchesStatus && matchesQuery;
    });
    if (sortBy === 'id') return [...list].sort((a, b) => a.id.localeCompare(b.id));
    if (sortBy === 'score-desc') return [...list].sort((a, b) => b.avgScore - a.avgScore);
    if (sortBy === 'score-asc') return [...list].sort((a, b) => a.avgScore - b.avgScore);
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [students, search, deptFilter, statusFilter, sortBy]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      id: generateId('AIDS-24'),
    });
    setFormError('');
    setModalOpen(true);
  };

  useEffect(() => {
    if (!autoOpenCreate) return;
    openAdd();
    onAutoOpenHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenCreate]);

  const openEdit = (student: StudentRecord) => {
    setEditing(student);
    setForm({
      id: student.id,
      name: student.name,
      email: student.email,
      department: student.department,
      year: student.year,
      semester: student.semester,
      status: student.status,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.id.trim() || !form.name.trim() || !form.email.trim()) {
      setFormError('Student ID, name, and email are required.');
      return;
    }
    if (!form.email.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }

    if (editing) {
      onUpdateStudent({
        ...editing,
        ...form,
        id: editing.id,
      });
    } else {
      onAddStudent({
        ...form,
        examsTaken: 0,
        avgScore: 0,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-[#E2E8F2] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID, name, or email..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filter by department"
            className="px-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:bg-white focus:border-[#2563EB]"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Active' | 'Inactive')}
            aria-label="Filter by status"
            className="px-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'name' | 'id' | 'score-desc' | 'score-asc')}
            aria-label="Sort students"
            className="px-3 py-2 text-sm bg-[#F8FAFD] border border-[#E2E8F2] rounded-lg text-slate-700 focus:outline-none focus:border-[#2563EB]"
          >
            <option value="name">Sort: Name</option>
            <option value="id">Sort: Student ID</option>
            <option value="score-desc">Sort: Highest Score</option>
            <option value="score-asc">Sort: Lowest Score</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0B1F3A] hover:bg-[#1A4070] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Student</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-[#E2E8F2] overflow-hidden">
        <div className="px-6 py-3.5 border-b border-[#E2E8F2] flex items-center justify-between text-xs text-slate-500">
          <span className="tabular-nums">
            Showing {filtered.length} of {students.length} students
          </span>
          <span>Click edit or delete to manage student records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-[#F8FAFD] border-b border-[#E2E8F2] text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Student ID</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4 text-right">Avg Score</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <p className="text-sm font-medium text-[#0B1F3A]">
                      No students match your filter
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Adjust the search query or add a new student record.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((student) => (
                  <tr
                    key={student.id}
                    className="hover:bg-[#F8FAFD] transition-colors"
                  >
                    <td className="py-3.5 px-6 font-mono text-xs font-medium text-[#1D4ED8] tabular-nums whitespace-nowrap">
                      {student.id}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#0B1F3A]">
                        {student.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {student.year} · {student.semester}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {student.email}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-[220px] truncate">
                      {student.department}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-medium text-[#0B1F3A] tabular-nums">
                      {student.avgScore}%
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={student.status} />
                    </td>
                    <td className="py-3.5 px-6">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(student)}
                          aria-label={`Edit ${student.name}`}
                          className="p-1.5 text-slate-500 hover:text-[#1D4ED8] hover:bg-[#E8F1FC] rounded-md transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(student)}
                          aria-label={`Delete ${student.name}`}
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Student' : 'Add New Student'}
        description="Records are saved in local demo state (ready for Flask & MySQL integration)."
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="student-id"
                className="block text-sm font-medium text-[#0B1F3A] mb-1"
              >
                Student ID
              </label>
              <input
                id="student-id"
                type="text"
                value={form.id}
                disabled={Boolean(editing)}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
              />
            </div>
            <div>
              <label
                htmlFor="student-name"
                className="block text-sm font-medium text-[#0B1F3A] mb-1"
              >
                Full Name
              </label>
              <input
                id="student-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Karthik Subramanian"
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="student-email"
              className="block text-sm font-medium text-[#0B1F3A] mb-1"
            >
              Email Address
            </label>
            <input
              id="student-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="student@college.edu"
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="student-dept"
                className="block text-sm font-medium text-[#0B1F3A] mb-1"
              >
                Department
              </label>
              <select
                id="student-dept"
                value={form.department}
                onChange={(e) =>
                  setForm({ ...form, department: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="student-year"
                className="block text-sm font-medium text-[#0B1F3A] mb-1"
              >
                Year &amp; Status
              </label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  id="student-year"
                  value={form.year}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      year: e.target.value as StudentRecord['year'],
                    })
                  }
                  className="px-2.5 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="I Year">I Year</option>
                  <option value="II Year">II Year</option>
                  <option value="III Year">III Year</option>
                  <option value="IV Year">IV Year</option>
                </select>
                <select
                  aria-label="Status"
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as StudentRecord['status'],
                    })
                  }
                  className="px-2.5 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          {formError ? (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end gap-3 pt-3 border-t border-[#E2E8F2]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-[#E2E8F2] rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#0B1F3A] hover:bg-[#1A4070] rounded-lg cursor-pointer"
            >
              {editing ? 'Save Changes' : 'Add Student'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteStudent(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        title="Delete student record?"
        message={`This will permanently remove ${
          deleteTarget?.name ?? 'this student'
        } (${deleteTarget?.id ?? ''}) from the current demo roster.`}
        confirmLabel="Delete Student"
        tone="danger"
      />
    </div>
  );
}
