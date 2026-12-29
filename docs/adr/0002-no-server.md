# 2. No server, and the report travels as a QR code

**Status:** accepted, December 2026

## The question

The old phone hangs next to the meter. The owner wants to see the month on another phone. How does it get there?

| | Account needed | Works without internet at the meter | What others could see | Cost |
| --- | --- | --- | --- | --- |
| A database in the cloud | yes | no | when somebody is at home | free only up to a limit |
| A direct connection (WebRTC) | no | only in the same network, and both phones have to be awake | nothing | needs a server to begin |
| **A QR code with the data in it** | no | yes, on the old phone | nothing | nothing |

A list of what is switched on when tells a stranger when a home is empty. That was the strongest reason against a database.

## Decision

The month is packed into the address behind a QR code, after the `#`. Browsers do not send that part to a server. A month with eight appliances and two weeks of days has to stay below 450 letters, and a test checks that.

Warnings cannot wait for a scan. So the old phone beeps, and the owner can switch on messages through [ntfy](https://ntfy.sh). Only the sentence of the warning is sent.

## Consequences

- The report is a photo of a moment. It has to be scanned again for newer numbers.
- If the old phone is lost, its diary is lost. The settings have a button to save a copy.
