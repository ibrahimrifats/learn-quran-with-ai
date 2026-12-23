# Delete Profile: erase the history, keep the sign-in

## Why

A reader who wants a fresh start could only delete the whole account. The
maintainer asked that "Delete Profile" in the apps removes the history from the
database and keeps the email.

## What changes

- New function `delete_my_history()`, for the signed-in reader only. It deletes
  the Ramadan plan, activity, reading days, points and onboarding, clears the
  profile answers, and signs out every device.
- The email, name, photo, invite code, invites and sent feedback stay.
- `delete_my_account()` is unchanged. The stores require it.
- The mobile contract, the privacy page and the texts in seven languages.

## Impact

The apps' "Delete Profile" fails with a clear message until this migration is
applied. No table or column changes.
