# Angular + GraphQL Employees CRUD

This repo is a deliberately small full-stack demo for learning three ideas together:

1. GraphQL as a language for asking for exactly the data you want.
2. Angular signals as a way to model UI state reactively.
3. CRUD as a sequence of GraphQL queries and mutations rather than many REST endpoints.

The app contains:

- An Angular 19 standalone frontend.
- A tiny Apollo Server with an in-memory employee list.
- A signals-based store that uses Apollo Client to execute GraphQL documents.

Apollo Client still sends the standard GraphQL-over-HTTP shape under the hood:

```json
{
  "query": "query Employees { employees { id name role department salary } }",
  "variables": {}
}
```

## What To Learn First

### 1. GraphQL schema first

GraphQL starts from a schema. In this project, the schema lives in [server/server.mjs](/Users/sridhardharmavarapu/Desktop/Research-Projects/Angular-graphql-demo/server/server.mjs:1).

The schema defines:

- `Employee`: the shape of an employee object.
- `EmployeeInput`: the shape the client must send for create/update operations.
- `Query`: read operations.
- `Mutation`: write operations.

This is a core GraphQL insight:

- A REST API is usually organized around URLs like `/employees` and `/employees/:id`.
- A GraphQL API is organized around a typed contract with fields and operations.

Instead of choosing a different URL for each action, the client sends a document that says what operation it wants to execute.

### 2. Query vs mutation

In this repo:

- `employees` is a query because it reads data.
- `createEmployee`, `updateEmployee`, and `deleteEmployee` are mutations because they change data.

Think of it this way:

- Query = "Please fetch data."
- Mutation = "Please perform a change and tell me the result."

### 3. Resolvers are the implementation behind the schema

The schema says what is possible.
Resolvers say how it actually happens.

Example mental model:

- Schema: "There is a field called `employees`."
- Resolver: "When someone asks for `employees`, return this array."

In production, a resolver might talk to a database. In this demo, Apollo Server calls resolvers against an in-memory array so the flow is easy to follow.

### 4. Signals are frontend state containers

The client store lives in [src/app/services/employees.store.ts](/Users/sridhardharmavarapu/Desktop/Research-Projects/Angular-graphql-demo/src/app/services/employees.store.ts:1).

Signals answer the question:

"What state should the UI react to?"

This store uses:

- `signal(...)` for writable state like `employees`, `isLoading`, and `errorMessage`.
- `computed(...)` for derived state like `employeeCount`, `totalPayroll`, and `selectedEmployee`.

Important signal insight:

- `employees` is the source of truth.
- `employeeCount` is derived from `employees`.
- We do not store both and manually keep them in sync.

That is one of the biggest practical benefits of signals: derived values stay declarative.

### 5. Angular form state and signal state are different

The component in [src/app/app.component.ts](/Users/sridhardharmavarapu/Desktop/Research-Projects/Angular-graphql-demo/src/app/app.component.ts:1) uses a reactive form for editing.

The form is not the same thing as the application store:

- The form represents temporary user input.
- The store represents current application data from the server.

An `effect(...)` bridges them:

- When the selected employee changes, the form gets patched with that employee's data.
- When no employee is selected, the form resets for a create flow.

This is a valuable Angular insight:

- Signals are excellent for app state.
- Reactive forms are excellent for user input modeling.
- It is normal to use both together.

## End-To-End Request Flow

Here is the lifecycle of "load employees":

1. `AppComponent` starts and calls `store.loadEmployees()`.
2. The store asks Apollo Client to run the `Employees` document.
3. Apollo Client sends the request to `http://localhost:4000/graphql`.
4. The server matches that query against the schema.
5. Apollo Server runs the `employees` resolver and returns the array.
6. Apollo Client receives the GraphQL response and normalizes it in its cache.
7. The store writes the result into the `employees` signal.
8. The template re-renders automatically because it reads that signal.

The mutation flow is almost the same, except the operation type is `mutation` and the resolver changes data first.

## Why the store keeps explicit GraphQL documents

You will see code like this in the store:

```ts
const CREATE_EMPLOYEE_MUTATION = gql`
  mutation CreateEmployee($input: EmployeeInput!) {
    createEmployee(input: $input) {
      id
      name
      role
      department
      salary
    }
  }
`;
```

This is useful for learning because it exposes three essential GraphQL ideas:

- Operation name: `CreateEmployee`
- Variables: `$input`
- Selection set: the exact fields we want back

That third point is what makes GraphQL feel different from REST.

Even after creating an employee, the client explicitly asks for:

- `id`
- `name`
- `role`
- `department`
- `salary`

GraphQL does not assume the response shape for you. You ask for it.

Apollo Client then adds client-side conveniences around those documents:

- `query(...)` and `mutate(...)` helpers
- an in-memory normalized cache
- consistent loading and error handling
- a place to add auth links or retry links later

## Files Worth Studying

- [server/server.mjs](/Users/sridhardharmavarapu/Desktop/Research-Projects/Angular-graphql-demo/server/server.mjs:1): Apollo Server setup, schema, and resolvers.
- [src/app/services/employees.store.ts](/Users/sridhardharmavarapu/Desktop/Research-Projects/Angular-graphql-demo/src/app/services/employees.store.ts:1): Apollo Client documents, operations, and signals state.
- [src/app/app.config.ts](/Users/sridhardharmavarapu/Desktop/Research-Projects/Angular-graphql-demo/src/app/app.config.ts:1): Apollo Client provider and cache setup.
- [src/app/app.component.ts](/Users/sridhardharmavarapu/Desktop/Research-Projects/Angular-graphql-demo/src/app/app.component.ts:1): form logic and signal-to-form synchronization.
- [src/app/app.component.html](/Users/sridhardharmavarapu/Desktop/Research-Projects/Angular-graphql-demo/src/app/app.component.html:1): how templates read signals directly.

## Run The App

Install packages:

```bash
npm install
```

Run backend and frontend together:

```bash
npm run start:all
```

Or run them separately:

```bash
npm run server
npm start
```

Frontend:

- `http://localhost:4200`

GraphQL endpoint and explorer:

- `http://localhost:4000/graphql`

Apollo Server exposes its browser landing page at the GraphQL endpoint, which is great for experimentation.

## GraphQL Queries To Try Manually

In the browser explorer at `http://localhost:4000/graphql`, try:

```graphql
query Employees {
  employees {
    id
    name
    role
  }
}
```

Notice that `department` and `salary` are not returned because you did not ask for them.

Now try:

```graphql
mutation CreateEmployee {
  createEmployee(
    input: {
      name: "Rina Patel"
      role: "QA Engineer"
      department: "Quality"
      salary: 82000
    }
  ) {
    id
    name
    salary
  }
}
```

This reinforces a key GraphQL pattern:

- Mutations can both change data and return fresh data in the same round trip.

## Design Choices In This Demo

- In-memory storage keeps the backend simple and readable.
- A store service keeps GraphQL details out of the component template.
- Signals make read state explicit and easy to inspect.
- Inline comments exist only where a concept is worth pausing on.

## Good Next Steps

If you want to deepen this demo later, the best next upgrades would be:

1. Add cache update logic inside mutations so you can compare local signals state with Apollo's normalized cache.
2. Replace the in-memory array with a real database.
3. Add field-level validation errors and show how GraphQL surfaces them.
4. Split the app into feature components once the current flow feels intuitive.
