# Security Specification: Packly Creative CRM

## Data Invariants
1. A **User** profile can only be created by the authenticated user themselves and must match their UID.
2. A **Task** can only be created by a user with the `unit_admin` or `admin` role.
3. Only an `admin` or `moderator` can change a Task status from `Pending` to `Approved` or `Rejected`.
4. Only a `design_lead` can assign a Task to a `designer`.
5. A **Designer** can only update an **Assignment** if they are the one assigned to it.
6. **PII Isolation**: User emails and roles are sensitive and should only be readable by authorized staff (admins/leads) or the user themselves.

## The Dirty Dozen Payloads (Rejection Targets)

1. **Identity Theft**: Unit Admin trying to create a user profile with another user's UID.
2. **Privilege Escalation**: Designer trying to update their own role to 'admin' in the `users` collection.
3. **Invalid Status Transition**: Unit Admin trying to mark their own submitted task as 'Approved' bypassing Admin review.
4. **Unauthorized Deletion**: Moderator trying to delete a completed task (tasks should be archived/immutable once done).
5. **Ghost Assignment**: Designer trying to assign a task to themselves.
6. **Task Hijacking**: Unit Admin A trying to edit a task submitted by Unit Admin B.
7. **Malformed Payload**: Task created with a 5MB "description" string (Denial of Wallet).
8. **Invalid Role Assign**: Unit Admin creating a task with status 'Completed' immediately.
9. **Relational Orphan**: Creating an assignment for a taskId that doesn't exist.
10. **PII Leak**: Random signed-in user listing all user profiles and their roles.
11. **Shadow Field**: Adding `isSuperAdmin: true` to a task update payload.
12. **Future Poisoning**: Setting `createdAt` to a date in the year 3000.

## Test Runner logic
The rules will enforce:
- `request.auth.uid == userId` for profile creation.
- `get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role` checks for specific actions.
- `affectedKeys().hasOnly()` for all updates.
- `isValidTask`, `isValidUser`, `isValidAssignment` helpers.
