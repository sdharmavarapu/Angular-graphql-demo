import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Employee } from './models/employee';
import { EmployeesStore } from './services/employees.store';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, CurrencyPipe],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
  readonly store = inject(EmployeesStore);

  private readonly formBuilder = inject(FormBuilder);

  // This is derived from the store rather than duplicated as writable state.
  readonly selectedEmployeeId = computed(() => this.store.selectedEmployee()?.id ?? null);

  readonly employeeForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    role: ['', [Validators.required, Validators.minLength(2)]],
    department: ['', [Validators.required, Validators.minLength(2)]],
    salary: [60000, [Validators.required, Validators.min(1000)]]
  });

  constructor() {
    this.store.loadEmployees().subscribe({ error: () => {} });

    effect(() => {
      const selectedEmployee = this.store.selectedEmployee();

      if (selectedEmployee) {
        this.employeeForm.patchValue({
          name: selectedEmployee.name,
          role: selectedEmployee.role,
          department: selectedEmployee.department,
          salary: selectedEmployee.salary
        });
      } else {
        this.employeeForm.reset({
          name: '',
          role: '',
          department: '',
          salary: 60000
        });
      }
    });
  }

  saveEmployee(): void {
    if (this.employeeForm.invalid) {
      this.employeeForm.markAllAsTouched();
      return;
    }

    const formValue = this.employeeForm.getRawValue();
    const selectedId = this.selectedEmployeeId();

    if (selectedId) {
      this.store.updateEmployee(selectedId, formValue).subscribe({ error: () => {} });
      return;
    }

    this.store.createEmployee(formValue).subscribe({ error: () => {} });
  }

  startEditing(employee: Employee): void {
    this.store.selectEmployee(employee.id);
  }

  resetForm(): void {
    this.store.selectEmployee(null);
  }

  deleteSelectedEmployee(): void {
    const selectedId = this.selectedEmployeeId();

    if (!selectedId) {
      return;
    }

    this.store.deleteEmployee(selectedId).subscribe({ error: () => {} });
  }

  reload(): void {
    this.store.loadEmployees().subscribe({ error: () => {} });
  }
}
