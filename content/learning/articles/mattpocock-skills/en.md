# Four Matt Pocock skills for a signup form

## Workshop exercise

A participant double-clicks the signup button. How can you tell that only one seat was taken?

- **grill-me** asks one question at a time before coding. Can two participants share an email address?
- **grill-with-docs** checks the existing project and its documentation. Ask which definition of a duplicate matches the code.
- **tdd** starts with a failing test, makes the smallest change that passes it, then refactors.
- **code-review** examines the changes. Could two simultaneous requests still take two seats?

## Try this

> Use tdd to show that submitting the same form twice reduces capacity by one. Show the failing test before the fix.

Ask for a separate concurrency test. Two consecutive submissions do not exercise simultaneous requests.

## Setup

Run the command in your project folder. Select the four workshop skills and `setup-matt-pocock-skills` for your agent. Run `/setup-matt-pocock-skills` once per project to choose where to track work and save documentation.

```sh
npx skills add mattpocock/skills
```

[Matt Pocock Skills](https://github.com/mattpocock/skills)
