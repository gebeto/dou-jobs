# job-filters-ui Specification

## Purpose

Lets visitors narrow the job list by city and by technology stack with one-click chips, combined with the text search.

## Requirements

### Requirement: Job locations
A job's locations SHALL be its `location` split on commas, each trimmed, empties dropped. A job with an empty `location` SHALL have no locations.

#### Scenario: Several cities
- **WHEN** a job's location is `Київ, Львів`
- **THEN** it belongs to both `Київ` and `Львів`

### Requirement: Location chips
The Location row SHALL show chip `0` "all" with the total job count, then chips `1`–`5` for the five locations with the most jobs, most first, each with its job count. Exactly the chip matching the active location SHALL appear pressed.

#### Scenario: Initial state
- **WHEN** the page loads with no `loc` in the URL
- **THEN** the "all" chip is pressed and every job passes the location filter

### Requirement: Filter by location
When a location is active, only jobs that have that exact location SHALL be listed. Clicking a chip or pressing its number key (`0`–`5`, outside text fields) SHALL make its location active; `0` and "all" SHALL clear it.

#### Scenario: Pick a city by key
- **WHEN** the user presses `1`
- **THEN** only jobs in the most common location are listed and chip `1` is pressed

#### Scenario: Location from URL outside the top five
- **WHEN** the page opens with `#loc=<city>` for a city that has no chip
- **THEN** jobs are filtered to that city and no location chip appears pressed

### Requirement: Stack filter configuration
Stacks SHALL come from `stack_filters.json`: an array of stacks with `id`, `label`, `keywords` and `libs`, each lib having `id`, `label` and `keywords`. A stack's own key SHALL be its `id`; a lib's key SHALL be `<stack id>/<lib id>`. With no valid stacks, the Stack row SHALL be hidden.

#### Scenario: Config missing
- **WHEN** `stack_filters.json` is missing, not an array, or fails to load
- **THEN** the Stack row is hidden and other features work normally

### Requirement: Stack keyword matching
A job SHALL match a key when any of that key's keywords appears in its title, description or tags, ignoring case, with no letter or digit directly before or after it (same boundary rule as CV tag matching).

#### Scenario: Library keyword
- **WHEN** the React stack has lib `nextjs` with keyword `next.js` and a description mentions `Next.js`
- **THEN** the job matches key `react/nextjs`

### Requirement: Stack chips and counts
The Stack row SHALL show one chip per stack with the number of jobs matching the stack or any of its libs. A stack chip SHALL be pressed when all its keys are selected, mixed when some are, unpressed otherwise. Chips with a count of 0 SHALL be dimmed.

#### Scenario: Some libs selected
- **WHEN** only `python/django` is selected
- **THEN** the Python chip shows the mixed state

### Requirement: Stack sub-rows
Below the stack chips, a sub-row SHALL be shown for the last opened stack and for every stack with a selected key. It SHALL contain a "<label> only" chip for the stack's own key and one chip per lib, each with its own job count and pressed state.

#### Scenario: Opening a stack
- **WHEN** the user clicks the unselected Python chip
- **THEN** all Python keys become selected and the Python sub-row appears

### Requirement: Toggling stack selection
Clicking a stack chip SHALL select all its keys, or deselect them all (and close its sub-row) if all were selected. Clicking a sub-row chip SHALL toggle that one key. While any key is selected, an "× clear" chip SHALL be shown that deselects everything and closes sub-rows.

#### Scenario: Clear
- **WHEN** keys are selected and the user clicks "× clear"
- **THEN** no key is selected, no sub-row is shown, and `stack` is removed from the URL

### Requirement: Filter by stack
A job SHALL pass the stack filter when, for every stack that has at least one selected key, it matches at least one of that stack's selected keys (OR within a stack, AND across stacks). The stack, location and text filters SHALL all apply together.

#### Scenario: Two stacks
- **WHEN** all Python keys and all React keys are selected
- **THEN** only jobs matching some Python key and some React key are listed

#### Scenario: Unknown key in URL
- **WHEN** the page opens with `#stack=python,unknown`
- **THEN** `python` is selected and `unknown` is ignored
