import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express4';
import cors from 'cors';
import express from 'express';

const app = express();

let employees = [
  {
    id: '1',
    name: 'Avery Stone',
    role: 'Frontend Engineer',
    department: 'Product Engineering',
    salary: 98000
  },
  {
    id: '2',
    name: 'Maya Chen',
    role: 'People Operations Lead',
    department: 'Operations',
    salary: 87000
  },
  {
    id: '3',
    name: 'Jonah Brooks',
    role: 'Data Analyst',
    department: 'Insights',
    salary: 91000
  }
];

const typeDefs = /* GraphQL */ `
  type Employee {
    id: ID!
    name: String!
    role: String!
    department: String!
    salary: Int!
  }

  input EmployeeInput {
    name: String!
    role: String!
    department: String!
    salary: Int!
  }

  type Query {
    employees: [Employee!]!
    employee(id: ID!): Employee
  }

  type Mutation {
    createEmployee(input: EmployeeInput!): Employee!
    updateEmployee(id: ID!, input: EmployeeInput!): Employee!
    deleteEmployee(id: ID!): Boolean!
  }
`;

const resolvers = {
  Query: {
    employees: () => employees,
    employee: (_, { id }) => employees.find((employee) => employee.id === id) ?? null
  },
  Mutation: {
    createEmployee: (_, { input }) => {
      // The resolver returns exactly the object shape the schema promises for Employee.
      const employee = {
        id: String(Date.now()),
        ...input
      };

      employees = [...employees, employee];
      return employee;
    },
    updateEmployee: (_, { id, input }) => {
      const existingEmployee = employees.find((employee) => employee.id === id);

      if (!existingEmployee) {
        throw new Error(`Employee with id "${id}" was not found.`);
      }

      const updatedEmployee = { ...existingEmployee, ...input };
      employees = employees.map((employee) => (employee.id === id ? updatedEmployee : employee));

      return updatedEmployee;
    },
    deleteEmployee: (_, { id }) => {
      const originalLength = employees.length;
      employees = employees.filter((employee) => employee.id !== id);
      return employees.length < originalLength;
    }
  }
};

const apolloServer = new ApolloServer({
  typeDefs,
  resolvers
});

app.use(cors());
app.use(express.json());

apolloServer
  .start()
  .then(() => {
    // Apollo handles parsing the GraphQL document, validating it against the schema,
    // and dispatching the operation to the matching resolver.
    app.use('/graphql', expressMiddleware(apolloServer));

    app.listen(4000, () => {
      console.log('Apollo GraphQL server ready at http://localhost:4000/graphql');
    });
  })
  .catch((error) => {
    console.error('Failed to start Apollo Server.', error);
    process.exitCode = 1;
  });
