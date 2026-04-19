import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, tap, throwError } from 'rxjs';
import { Apollo, gql } from 'apollo-angular';

import { Employee, UpsertEmployeeInput } from '../models/employee';

interface EmployeesQueryData {
  employees: Employee[];
}

interface CreateEmployeeMutationData {
  createEmployee: Employee;
}

interface UpdateEmployeeMutationData {
  updateEmployee: Employee;
}

interface DeleteEmployeeMutationData {
  deleteEmployee: boolean;
}

const EMPLOYEE_FIELDS = `
  id
  name
  role
  department
  salary
`;

const EMPLOYEES_QUERY = gql`
  query Employees {
    employees {
      ${EMPLOYEE_FIELDS}
    }
  }
`;

const CREATE_EMPLOYEE_MUTATION = gql`
  mutation CreateEmployee($input: EmployeeInput!) {
    createEmployee(input: $input) {
      ${EMPLOYEE_FIELDS}
    }
  }
`;

const UPDATE_EMPLOYEE_MUTATION = gql`
  mutation UpdateEmployee($id: ID!, $input: EmployeeInput!) {
    updateEmployee(id: $id, input: $input) {
      ${EMPLOYEE_FIELDS}
    }
  }
`;

const DELETE_EMPLOYEE_MUTATION = gql`
  mutation DeleteEmployee($id: ID!) {
    deleteEmployee(id: $id)
  }
`;

@Injectable({ providedIn: 'root' })
export class EmployeesStore {
  private readonly apollo = inject(Apollo);

  readonly employees = signal<Employee[]>([]);
  readonly selectedEmployeeId = signal<string | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');

  readonly employeeCount = computed(() => this.employees().length);
  readonly totalPayroll = computed(() =>
    this.employees().reduce((sum, employee) => sum + employee.salary, 0)
  );
  readonly selectedEmployee = computed(() => {
    const selectedId = this.selectedEmployeeId();
    return this.employees().find((employee) => employee.id === selectedId) ?? null;
  });

  loadEmployees() {
    this.isLoading.set(true);
    this.errorMessage.set('');

    return this.apollo
      .query<EmployeesQueryData>({
        query: EMPLOYEES_QUERY,
        // We fetch from the network on demand because the teaching focus here is:
        // GraphQL document -> Apollo Client -> signals state.
        fetchPolicy: 'network-only'
      })
      .pipe(
      tap((response) => {
        const data = response.data;
        if (!data) {
          throw new Error('Apollo Client returned no employees data.');
        }

        this.employees.set(data.employees);
      }),
      map(() => void 0),
      catchError((error) => this.handleError(error, 'Failed to load employees.')),
      finalize(() => {
        this.isLoading.set(false);
      })
    );
  }
  createEmployee(input: UpsertEmployeeInput) {
    this.isSaving.set(true);
    this.errorMessage.set('');

    return this.apollo
      .mutate<CreateEmployeeMutationData>({
        mutation: CREATE_EMPLOYEE_MUTATION,
        variables: { input }
      })
      .pipe(
      tap((response) => {
        const data = response.data;
        if (!data) {
          throw new Error('Apollo Client returned no created employee data.');
        }

        this.employees.update((currentEmployees) => [
          ...currentEmployees,
          data.createEmployee
        ]);
        this.selectedEmployeeId.set(data.createEmployee.id);
      }),
      map(() => void 0),
      catchError((error) => this.handleError(error, 'Failed to create employee.')),
      finalize(() => {
        this.isSaving.set(false);
      })
    );
  }
  updateEmployee(id: string, input: UpsertEmployeeInput) {
    this.isSaving.set(true);
    this.errorMessage.set('');

    return this.apollo
      .mutate<UpdateEmployeeMutationData>({
        mutation: UPDATE_EMPLOYEE_MUTATION,
        variables: { id, input }
      })
      .pipe(
      tap((response) => {
        const data = response.data;
        if (!data) {
          throw new Error('Apollo Client returned no updated employee data.');
        }

        this.employees.update((currentEmployees) =>
          currentEmployees.map((employee) =>
            employee.id === id ? data.updateEmployee : employee
          )
        );
        this.selectedEmployeeId.set(data.updateEmployee.id);
      }),
      map(() => void 0),
      catchError((error) => this.handleError(error, 'Failed to update employee.')),
      finalize(() => {
        this.isSaving.set(false);
      })
    );
  }

  deleteEmployee(id: string) {
    this.isSaving.set(true);
    this.errorMessage.set('');

    return this.apollo
      .mutate<DeleteEmployeeMutationData>({
        mutation: DELETE_EMPLOYEE_MUTATION,
        variables: { id }
      })
      .pipe(
      tap(() => {
        this.employees.update((currentEmployees) =>
          currentEmployees.filter((employee) => employee.id !== id)
        );

        if (this.selectedEmployeeId() === id) {
          this.selectedEmployeeId.set(null);
        }
      }),
      map(() => void 0),
      catchError((error) => this.handleError(error, 'Failed to delete employee.')),
      finalize(() => {
        this.isSaving.set(false);
      })
    );
  }

  selectEmployee(id: string | null): void {
    this.selectedEmployeeId.set(id);
  }

  private handleError(error: unknown, fallbackMessage: string) {
    const message = error instanceof Error ? error.message : fallbackMessage;
    this.errorMessage.set(message);
    return throwError(() => error);
  }
}
