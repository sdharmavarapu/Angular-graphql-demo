export interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  salary: number;
}

export interface UpsertEmployeeInput {
  name: string;
  role: string;
  department: string;
  salary: number;
}
