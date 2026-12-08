# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [v1.12.0] - 2026-12-08

### Added

- **Operational Daily Activity Log**: Added a dedicated **Daily Activity Log** page under the Operational menu so engineers, supervisors, and super admins can record, filter, search, edit, delete, and export daily work activities to Excel with date, activity title, description, input source, shift, and team member details.
- **Flexible Shift Entry**: Enabled choosing an existing shift, entering a custom shift label freely, or letting the system detect the shift automatically from the team member's work schedule for that date.
- **External Activity Submissions & Sync**: Added support for external tools to send single or bulk daily activity entries and retrieve recorded logs using Open API tokens with dedicated read and write permissions in System Configuration.
- **Interactive API Testing Support**: Updated the Open API documentation page so administrators can test submitting activity data directly from the browser using an editable sample request and ready-to-copy command examples.
- **Public Dashboard Additional Activity Modal & Excel Export**: Added an **Additional Activity** button showing the activity count on each engineer card inside the **Ticket Overview** tab to open a popup window displaying that engineer's activity records, and added a **Daily Activities** worksheet to the Public Dashboard Excel export alongside a standalone Excel export on the Operational page.

### Security

- **Role & Company Access Safeguards**: Restricted activity editing and deletion so engineers can only change their own records while supervisors are limited to members of their own company, enforced permission and company boundaries on external submissions, and prevented unsafe formula characters from executing in exported Excel files.

## [v1.11.0] - 2026-12-07

### Added

- **Granular User Visibility Controls**: Added per-module visibility settings (`show_in_dashboard`, `show_in_roster`, `show_in_whatsapp`, `show_in_api`, and `show_in_rotation`, synced with `show_in_reports`) so Super Admins and Supervisors can appear on operational boards and reports when enabled, or non-operational accounts can be excluded cleanly.
- **Collapsible Visibility Checklist**: Added a collapsible **Visibility** section below the weekly shift schedule in user creation, edit, and account verification forms with Select All / Clear actions, role-based defaults, and missing Employee ID alerts.
- **User List Visibility Column & Detail Modal**: Added a dedicated **Visibility** column in User Management showing an interactive summary badge (`X/5` or `Nonaktif`) that opens a detail dialog with per-module display status and an **Edit Visibility** shortcut.

### Changed

- **Unified Report & Operational Scopes**: Standardized Public Dashboard, Leaderboard, Work Roster & Roster Export, WhatsApp Ops Snapshot, Open API v1, and Rotation candidate queries to read from centralized `User` visibility scopes (`visibleInDashboard`, `visibleInRoster`, `visibleInWhatsapp`, `visibleInApi`, `visibleInRotation`).
- **Role-Safe Verification Defaults**: Pre-populated visibility checkboxes based on the assigned role during new account verification while keeping `pool_account` records permanently excluded from all operational reports.

### Security

- **Inactive & Pool Account Login Enforcement**: Blocked password logins (`Fortify::authenticateUsing`) and Azure SSO logins (`AzureAuthController`) for inactive accounts (`is_active = false`) and `pool_account` users, and automatically signed out active sessions in `EnsureUserIsVerifiedAndOnboarded` if an account becomes inactive.

### Fixed

- **WhatsApp Snapshot Super Admin Leakage**: Updated `OpsSnapshotBuilder` to use `User::visibleInWhatsapp()` instead of excluding only pool accounts, keeping daily WhatsApp operational reports consistent with the Public Dashboard and Work Roster.

## [v1.10.0] - 2026-12-06

### Added

- **Engineer-Based Open API v1 (JSON)**: Added read-only JSON endpoints (`/api/v1/engineers/records` and `/api/v1/engineers/{identifier}/records`) for external automation integrations to fetch batched engineer summaries, ticket metrics/records, and daily attendance records in a single payload, alongside separate `/api/v1/engineers`, `/api/v1/tickets`, `/api/v1/tickets/{ticketNo}`, and `/api/v1/attendance` endpoints.
- **Flexible Period & Incremental Filtering**: Added mutually-exclusive time filters across Open API endpoints supporting single date (`date`), date range (`date_from` and `date_to` up to 366 days), or month and year (`year` and `month`), plus `updated_since`, status, company, and pagination filters.
- **Open API Token Management**: Added an **Open API** tab in System Configuration for Super Admins to create, scope (`engineers:read`, `tickets:read`, `attendance:read`), company-restrict, activate/deactivate, and revoke Bearer tokens with one-time plain-text reveal and usage tracking.
- **Interactive Open API Documentation & Playground**: Added a dedicated **Open API Docs** page (`/admin/api-docs`) under Systems Management with parameter docs, period filter controls, live HTTP request testing (`Authorization: Bearer` or `X-Api-Key`), JSON response inspection, cURL snippets, and OpenAPI 3.0.3 JSON export (`/admin/api-docs/spec`).

### Changed

- **Sidebar Navigation Placement**: Added **Open API Docs** inside Systems Management above **Systems Log** so **Systems Log** stays at the bottom of the group.

### Security

- **Hashed API Tokens & PII Exclusion**: Stored Open API Bearer tokens strictly as SHA-256 hashes verified in constant time, enforced strict scope and company isolation checks with 60 requests/minute rate limiting, and excluded sensitive account fields (`email`, `phone_number`, secrets) from API JSON payloads.

### Fixed

- **Backup Archive Queue Memory Exhaustion**: Replaced in-memory `.tar.gz` compression in `ArchivePackageService` with chunked file streaming gzip compression so large production backup queue jobs complete without hitting PHP memory limits.

## [v1.9.0] - 2026-12-06

### Added

- **Backup & Restore Center**: Added a dedicated Backup & Restore page for Super Admins under Systems Management to create, monitor, download, restore, and delete system backups from one place.
- **Database and File & Image Backups**: Added support for creating separate **Database** and **File & Image** backups in a single standardized `.tar.gz` archive format, complete with automatic file integrity verification and optional notes.
- **Restore Safeguards & Confirmation**: Enabled restoring either directly from server backups or by uploading a `.tar.gz` archive (with automatic backup-type detection from the filename), protected by mandatory `RESTORE` confirmation, Super Admin password verification, and a confirmation modal when deleting archives.
- **Automatic Sign-Out After Database Restore**: Automatically signs out all active sessions and returns to the login screen once a database restore finishes so user access stays in sync with the restored data.

### Changed

- **Sidebar Systems Management Order**: Moved the expandable **Systems Log** menu to the bottom of the Systems Management sidebar section, placing **System Configuration**, **Active Sessions**, and **Backup & Restore** above it.
- **Streamlined Backup & Restore Forms**: Removed redundant connection and output-format dropdowns as well as automatic pre-restore snapshot generation so backup creation and database restoration run directly without extra steps or duplicate archive entries.

### Fixed

- **Empty File & Image Backup Downloads**: Fixed an issue where File & Image backups created when no media files were present yet resulted in zero-byte records and not-found download errors.
- **Archive Download & Re-Upload Reliability**: Fixed archive file downloads and validation so downloaded backup files remain intact and can be uploaded directly into Upload & Restore without corruption errors, while safely handling older backup records in the archive history.

## [v1.8.2] - 2026-12-05

### Added

- **Mail Logs & Delivery Tracking**: Added a dedicated Mail Logs page for Super Admins to monitor outgoing system emails, including delivery status (Sent, Failed, Sending), recipient information, send timestamps, search and status/date filters, and a detail view displaying error messages when delivery fails.
- **SMTP Configuration & Test Email**: Added a Mail / SMTP tab inside System Configuration so Super Admins can configure the mail driver, connection scheme, host, port, username, encrypted password, and default sender details directly from the dashboard, along with a Send Test Email tool to verify delivery immediately.

### Changed

- **Collapsible Systems Log Menu**: Grouped Schedule Logs, Activity Logs, and Mail Logs inside an expandable Systems Log menu under Systems Management in the navigation sidebar.
- **System Configuration Tabs**: Updated the System Configuration tab bar to match the Feedback & Evaluation layout with section icons and preserved the currently selected tab across saves and refreshes.

## [v1.8.1] - 2026-12-05

### Added

- **Overlapping Date Prevention**: Blocked engineers and reviewers from submitting or approving rotation requests that overlap with an existing pending or active rotation period. Both the request and approval forms now highlight occupied date ranges and show instant conflict warnings, while still allowing re-submission on dates from previously rejected or cancelled requests.
- **Active Rotation Scope Update**: Added the ability on Active & History Monitoring for Super Admins, Supervisors, and designated PICs to update ongoing assignments, allowing a Workplace rotation to be upgraded into a Dual Rotation (Workplace & SOW) or adjusted in date with automatic SOW compatibility checks.
- **Approval Form Safeguards**: Locked the engineer selection field when processing an existing rotation request and prevented the same request from being approved twice.

### Fixed

- **Duplicate Rotation Entries on Approval**: Fixed an issue where approving an engineer's rotation request created a second rotation entry instead of activating the original request. Approved requests now transition directly into an active rotation while preserving the complete request and assignment record.

## [v1.8.0] - 2026-12-05

### Added

- **Engineer Rotation Management**: Introduced end-to-end support for Workplace, Job, and Dual (Workplace & SOW) rotations, covering self-service engineer requests, direct supervisor/admin assignment, and an Active & History Monitoring board with remaining-day countdowns.
- **Master Workplaces & Scopes of Work**: Added management pages for Workplaces (including M5 Minesite and M2 Minesite) and Scopes of Work (including Desktop Support and Sys & Infra Administrator), complete with designated PIC assignments for each location and SOW.
- **Rotation Review & Rejection Workflow**: Enabled Super Admins, Supervisors, and designated Workplace or SOW PICs (excluding self-submitted requests) to approve and assign incoming requests or reject them with a mandatory reason visible on the request list.
- **SOW Compatibility & History Comparison**: Added automatic SOW readiness checks comparing target role requirements against an engineer's current assignment and skills gained from prior rotations, alongside automatic detection of the engineer's latest workplace and SOW.
- **Feedback & Evaluation Hub**: Added post-rotation evaluations restricted exclusively to the rotated engineer and designated target PICs, while giving Super Admins a read-only monitoring view with summary metrics, PIC recommendations, filters, and pagination.

## [v1.7.1] - 2026-10-31

### Added

- **Multiple Work Group Selection**: Added a searchable checkbox dropdown with Apply and Clear actions. Dashboard ticket, attendance, and analytics queries now support selecting multiple work groups, while existing single-group URLs remain supported.
- **Export Filter Summary**: Added the selected work group names to the header of all three export sheets. Exports without a group selection display `All work groups`.

### Fixed

- **Public Dashboard Export Timeout**: Reduced spreadsheet styling overhead by writing ticket details directly to the worksheet in batches of 1,000 rows and applying borders to the data range instead of parsing borders on every HTML cell. Preserved summary sections, ticket columns, and duration formatting.
- **Export Execution Limit**: Increased the PHP execution limit to 300 seconds specifically for Public Dashboard exports, allowing more time for queries and multi-sheet workbook generation.
- **Spreadsheet Formula Handling**: Exported ticket values beginning with `=` as text to prevent them from being interpreted as formulas.
- **Dashboard Export Filters**: Passed selected work groups to all three export sheets, applied ticket search and status filters to ticket summaries and issue statistics, and preserved the selected ticket sorting in exports.
- **Sticky Company Alignment**: Centered the company name alongside the sticky dashboard tabs and kept it on one line with horizontal scrolling on smaller screens.

### Changed

- **Ticket Sheet Column Widths**: Replaced automatic column sizing with fixed widths to avoid scanning every ticket cell during export.

## [v1.7.0] - 2026-10-20

### Added

- **Leave Approval Workflows**: Added company and group approval rules supporting Any One Approver, All Approvers, and sequential or parallel processing.
- **Leave Approval Page**: Added pending approval tasks with approve/reject actions, required rejection reasons, and approval-chain details.
- **Approval Status Tracking**: Added a Leave Request status modal showing approvers, decisions, timestamps, and rejection reasons. Any One Approver displays `or` between approvers and closes remaining tasks after approval.
- **Email Notifications**: Added queued emails for new tasks, reminders, approved/rejected requests, and automatically approved sick/personal leave requests, using the account verification email layout.
- **Single-Use Email Actions**: Added Approve, Reject, and View Pending Approvals buttons. Decision links require the assigned approver to sign in, expire after 48 hours, and become invalid after use or task closure. New reminder emails replace previous decision links.
- **Approval Result Page**: Email approval runs automatically after authentication and displays approval details, including the approver, timestamp, and overall request status. Reject opens a form requiring a reason.
- **Scheduled Reminders**: Registered daily reminders at 09:00 Asia/Makassar for pending tasks older than 24 hours. Added the configurable `leave_reminders_cron` setting to `SettingSeeder`, using the existing Redis-backed settings cache.

### Changed

- **Leave Request Interface**: Updated the list, filters, create form, and edit/delete dialogs to English. Standardized leave types as Annual Leave, Sick Leave, and Personal Leave.
- **Shared Leave Badges**: Unified leave-type labels and badge colors between Leave Request and the public dashboard, including dark mode.
- **Approval Table**: Removed the Status Approver column while retaining approval details in the confirmation modal.
- **Approval Persistence**: Updated the existing leave workflow migration with a closed task status and hashed email token, expiry, and consumption fields.

### Fixed

- **Repeated Approval Decisions**: Added transactional row locking and task-state validation to prevent repeated decisions and invalidate related email actions when tasks are completed through the dashboard or email.
- **Dashboard Account Filtering**: Removed the Employee ID `Z` prefix requirement from engineer summaries while excluding Super Admin and Pool Account roles.

## [v1.6.3] - 2026-09-26

### Added
- **Sticky Navbar Top Engineer Tab**: Added a dedicated "Top Engineer" navigation button to the Sticky Filter Bar on the Public Dashboard, allowing seamless tab switching while scrolling deep into the page.

### Changed
- **Schedule Logs Performance Overhaul**: Completely resolved massive loading delays and timeout issues on the Admin Schedule Logs page (which was struggling to load over 236k+ rows and 27MB of data). 
  - Switched from standard `paginate()` to `simplePaginate()` to completely bypass the extremely slow `COUNT(*)` SQL execution on the massive logs table.
  - Excluded the massive `output` and `metadata` columns from the primary data load to drastically reduce the JSON payload size sent to the browser.
  - Implemented an on-demand API endpoint (`/admin/schedule-logs/{id}`) that lazily fetches the full output and metadata only when a user clicks the "View Details" button, making the initial page load virtually instantaneous.
- **Attendance Badge Coloring**: Differentiated the color coding for specific employee attendance statuses in the Engineer Cards to improve visual scanning. "Sick Leave" is now Orange, "Excused" (formerly Permission) is now Amber, and "On Leave" (formerly Leave) is now Violet, separating them from the standard "On Duty" Blue.
- **Mobile Responsive Dashboard Pane**: Completely overhauled the Public Dashboard tab navigation to be fully responsive on mobile devices. The main tab pane now wraps gracefully instead of overflowing horizontally, and the Sticky Navbar now features a horizontally scrollable tab list with repositioned mobile filters for improved mobile UX.

## [v1.6.2] - 2026-09-11

### Changed
- **Decoupled Leaderboard Filters**: The Top Leaderboard Engineer tab has been re-isolated to use its own dedicated URL query parameters (`monthld` and `yearsld`) which default to the current month, preventing it from inadvertently inheriting the global daily date range filter.

### Fixed
- **Engineer Workload Synchronization**: Fixed a critical bug where the Engineer Workload cards (showing Assigned, Pending, and In Progress counts) in the Ticket Overview tab were incorrectly locked to the Leaderboard's monthly calendar instead of faithfully following the user's global Date Range selection.

## [v1.6.1] - 2026-09-10

### Fixed
- **Bug Export Excel**: Fixed major bugs in the Excel export functionality where the ticket detail list was missing. Added proper export mappings and ensured the Top Engineer Leaderboard is accurately embedded based on the active dashboard date filter.
- **Global Dashboard Filtering Sync**: Fixed an issue where Search and Ticket Status filters were only applied to the bottom table. These filters now correctly dynamically filter the entire dashboard's statistics (Ticket Overview, KPI Stats, SLA Trends, Trending Issues, etc.).

## [v1.6.0] - 2026-09-01

### Added
- **Pool Dispatch Performance Tracking**: Introduced tracking for tickets dispatched by Regional Pool Accounts. The system now logs the assignment history and calculates the `dispatch_time_seconds` representing the waiting time before a ticket is handed over to an Engineer.
- **Pool SLA Dashboard Component**: Added a new `PoolPerformanceCard` in the Public Dashboard's KPI metrics section, featuring a dynamic list of Regional Pool Accounts ranked by their average dispatch speeds.
- **Pool Account Role Integration**: Added a dedicated `PoolAccount` role. Included a `RoleSeeder` into the `docker-compose.yml` initialization process to automatically provision the role on deployment.

### Changed
- **Global Leaderboard Cleanup**: Removed the small global Leaderboard card from the KPI section, streamlining the layout, as the Top Engineer tab now serves this purpose.
- **Role Isolation**: Pool Accounts are now fully isolated and excluded from standard roster views, leaderboards, and Verification/WhatsApp reports to prevent statistical contamination.

### Fixed
- **SLA Handover Blind Spot**: Patched the `upsertCompleted` and `upsertOpen` sync logic in `TicketRepository` to actively detect and handle "Blind spot" tickets that were handed over between sync intervals, ensuring their SLA calculations are accurately updated.

## [v1.5.1] - 2026-08-31

### Added
- **Leaderboard Filter Decoupling**: The Top Leaderboard Engineer tab now has its own independent Month and Year dropdown filters, decoupling it from the global dashboard date range. This allows historical leaderboard viewing without affecting main dashboard metrics.
- **Leaderboard Skeleton Loading**: Implemented skeleton loading animations for the active engineers and podium cards, preventing visual layout jumps during asynchronous Inertia requests.
- **Admin SharePoint Control**: Added UI controls in the Admin Settings to easily trigger manual SharePoint syncs ("Test Sync Initiatives") and configure its background Cron schedule (`sync_sharepoint_initiatives_cron`) dynamically.
- **Docker Compose Integration**: The `SettingSeeder` is now fully idempotent (`firstOrCreate`) and securely embedded into the `docker-compose.yml` initialization process, ensuring seamless CI/CD deployments.

### Changed
- **Robust ETL Pivot Matching**: Transitioned the frontend fuzzy-matching logic entirely to the backend. The `SharePointSyncService` now accurately bridges SharePoint initiatives to exact engineer accounts via an `initiative_user` pivot table using strict multi-word NLP boundaries, eliminating false positive overlaps (e.g., matching "Aryawijaya" with "Wijaya").

### Fixed
- **Inertia Deferred Props**: Fixed a critical bug where deferred properties (such as `engineers` data) would silently vanish ("No data available") during partial Inertia filter visits.

## [v1.5.0] - 2026-08-27

### Added
- **SharePoint Initiatives Integration**: Implemented a highly optimized, bulk-processing synchronization engine (`SharePointSyncService`) to fetch active initiatives from Microsoft SharePoint Lists directly into the local database without N+1 query issues.
- **Top Engineer Leaderboard Overhaul**: Redesigned the Top Engineer Leaderboard UI with a new dynamic expanded panel. It now features an interactive 6-Month historical "Ticket Solved Volume" trend chart (`EngineerTrendChart`) and an active list of the engineer's assigned SharePoint Initiatives.
- **Scheduler Logs**: Automated background tasks (like `opstoday:sync-sharepoint`) are now tightly integrated with the `ScheduleLog` model to track execution times, statuses, and robust error metrics in real-time.

### Changed
- **SLA Exemption for Non-Standard Tickets**: Adjusted the SLA calculation logic across the board. Tickets containing non-numeric characters (e.g., NSS, IA) in their `ticket_no` are now forcefully exempted from Average Response Time, Average Resolution Time, and Compliance Trend Chart calculations. Their workload volume is still safely counted in the "Closed" / "In Progress" tallies, but their SLA fields will cleanly output a dash (`-`).

## [v1.4.3] - 2026-08-13

### Added
- **Account Inactive Badges**: Added visual indicators for inactive accounts on the Attendance Report page. A prominent "Account Inactive" badge now appears next to the user's name, and days without attendance are explicitly labeled as "Nonaktif" rather than "Alpha" to preserve accurate statistics. Historical attendance data from before deactivation is still safely retained and displayed.

### Changed
- **Inactive User Filtering**: System-wide hardening to ensure inactive users (`is_active = false`) are completely excluded from backend syncs and queues. They are now actively blocked from being processed during Ticket Synchronization (`TicketSyncService`) and removed from the Admin Verification Queue.

### Fixed
- **Docker OpenSSL Configuration**: Fixed a critical infrastructure issue where a custom OpenSSL configuration (intended for legacy SQL Server TLS 1.0 support) was causing segmentation faults (`exit code 139`) during the Docker build stage and breaking `cURL` (HTTPS) requests. The OpenSSL override is now isolated solely to the final production stage and correctly uses the `TLSv1` syntax protocol.

## [v1.4.2] - 2026-08-13

### Changed
- **Direct SQL Server Attendance Sync**: Migrated the attendance (fingerprint) synchronization architecture. The system now directly connects to the SQL Server database (`smartweb_b/up`) via a new `fingerprint_sqlsrv` database connection, completely bypassing the legacy external Node.js API.
- **Dynamic Attendance Filtering**: Replaced static NIK queries with dynamic fetching of all active employees (`is_active = true`), ensuring seamless data integrity for new or reactivated personnel.

## [v1.4.1] - 2026-08-10

### Fixed
- **NSS Ticket Creation Date Bug**: Fixed a bug in the automated string-ticket (e.g., NSS, REQ, INC) cleanup process where the `api_creation_date` of a forcefully closed ticket was incorrectly being overwritten with its closing date. Now, the system safely preserves the original API creation date, or falls back to `first_seen_at`, ensuring that ticket intake (created) volume charts remain accurate.

## [v1.4.0] - 2026-07-30

### Added
- **Compliance Trend Line Chart**: Introduced a new line chart in the Team KPI section that visualizes the average Response Time and Resolution Time over time, with configurable SLA target threshold lines drawn directly on the chart for easy comparison.
- **Compliance Ticket Volume Bar Chart**: Added a new stacked bar chart alongside the trend chart that breaks down ticket volumes into four categories: Compliant, Exceeded Response Target, Exceeded Resolution Target, and Unresolved (In Progress) — giving a clear picture of compliance performance at a glance.
- **Multi-Period Chart Views**: Both new charts support three viewing modes — 7 Days (Daily), This Month (Weekly), and This Year (Monthly) — automatically adjusting to the date range selected in the dashboard filter.
- **Unresolved Tickets on Volume Chart**: The Volume chart includes an "Unresolved (In Progress)" category shown in blue, making it easy to see how many tickets are still open alongside completed ones.
- **Minute Conversion on Chart Hover**: Hovering over data points on the Trend line chart now automatically shows the equivalent in minutes or hours+minutes (e.g., `0.8 hr → 48 mins`, `4.5 hr → 4h 30m`), so you no longer need to manually calculate decimal hour values.
- **Skeleton Loading for Charts**: The Ticket Overview section now displays proper skeleton placeholders while the compliance charts are loading, providing a smoother visual experience.

### Changed
- **Renamed "SLA" to "Compliance"**: All labels, titles, and descriptions across the dashboard now use "Compliance" and "Target" terminology instead of "SLA" for clearer, more intuitive language (e.g., "Compliant", "Exceeded Response Target", "Exceeded Resolution Target").
- **Unified Chart Filter Controls**: The time period selector (7 Days, This Month, This Year) for both the Trend and Volume charts is combined into a single shared toolbar for a cleaner, more streamlined experience.
- **Consistent Chart Layout**: Both dashboard charts now have the same height and a single-row legend layout, eliminating visual misalignment between cards.
- **Ticket Overview Section Restructure**: The Ticket Overview area (Active Ticket Distribution + Issue Trends) has been restructured with improved container nesting and spacing to accommodate the new compliance charts below it.
- **Public Dashboard Architecture Refactor**: Refactored the dashboard page from a large monolithic component (~900 lines) into a clean, highly maintainable composition layout (~230 lines) by extracting custom hooks (`useDashboardFilters`) and 5 dedicated UI section components, strictly adhering to frontend design guidelines.

### Fixed
- **Incorrect Average Resolution on Chart**: Fixed a bug where the average resolution time shown on the Compliance Trend chart was significantly different from the value on the KPI summary card. Both now display the exact same number when viewing the same period.

## [v1.3.4] - 2026-07-25

### Fixed
- **Shift Auto-Match Tie-Breaker**: Fixed an issue where users were being assigned an incorrect shift (e.g., 8-17 instead of 8-12) if multiple shifts started at the exact same time, causing massive false "Early Leave" penalties (e.g., 300 minutes). The system now intelligently uses the user's `Check-Out` time as a tie-breaker to accurately assign the shift that best matches their actual work duration.
- **Dropdown Filter Blinking**: Resolved a UI glitch on the Public Dashboard where the selected text inside the "Work Group" dropdown would temporarily disappear or flash during partial Inertia data fetching. The data is now loaded synchronously on initial render.

## [v1.3.3] - 2026-07-25

### Added
- **Work Group Filter on Public Dashboard**: Added a new "Work Group" dropdown in the public dashboard's filter pane. This pulls data dynamically from the `Group` master data and accurately filters the entire dashboard (attendance, ticket metrics, KPIs, and engineer summaries) by scoping to the assigned user's group rather than the ticket's static work group field.

## [v1.3.2] - 2026-07-24

### Added
- **Auto-Sweep NSS Tickets**: Introduced an automated sweep function during the Completed Ticket Sync process to instantly detect, calculate resolution times, and gracefully close legacy non-standard (NSS) tickets that were stuck in a 'disappeared' state.

### Changed
- **Proactive Ticket Disappearance**: Adjusted the Open Ticket Sync logic so that whenever non-numeric tickets (e.g., NSS-) disappear from the API, they are immediately forcefully closed rather than just flagged as missing.
- **DRY Time Calculations**: Refactored the resolution time and completion date calculation for string-based tickets into a centralized, reusable `forceCloseStringTicket` repository helper.

### Fixed
- **Dashboard Chart Label Overlap**: Fixed visual clutter on the public dashboard's `WorkGroupChart` where X-axis labels would overlap on smaller screens. Implemented dynamic 45-degree text rotation, strict character truncation (limiting to 12 chars), and automatic label skipping.
- **Chart TypeScript Typings**: Resolved a strict TypeScript compilation error regarding `this.getLabelForValue` within the Chart.js callback by explicitly referencing the local `labels` array index via closure instead.

## [v1.3.1] - 2026-07-09

### Added
- **System Configuration Module**: Introduced a comprehensive System Configuration page allowing super admins to dynamically manage SLA variables, Scheduler crons, and other settings directly from the UI without modifying `.env` or database manually.
- **Real-Time AI Progress Tracking**: Integrated a live progress bar and pseudo-terminal console within the new "AI Integrations" tab. The UI now actively polls Redis to display the real-time execution progress of the `ops:backfill-ai-tickets` background command.
- **In-App Command Testing**: Added action buttons inside the Scheduler tab to manually trigger background jobs immediately (e.g., Morning/Evening WhatsApp Snapshots, Ticket Syncs) and receive direct UI feedback upon completion.

### Changed
- **Unified Settings UI**: Merged the 'SLA' and 'Attendance' settings into a single, cohesive 'SLA KPC' configuration group. Tabs in the configuration page are now rendered dynamically based on database groups.
- **Command Execution Architecture**: Restructured `SettingController` to execute UI test commands synchronously (`Artisan::call`) to guarantee reliable WhatsApp Snapshot delivery on Windows, while preserving asynchronous, non-blocking execution (`Process::start`) exclusively for long-running AI Backfill tasks.

### Fixed
- **Redis Cache Serialization**: Resolved persistent `__PHP_Incomplete_Class` exceptions by standardizing the `SettingRepository` cache layer to strictly use pure associative arrays, preventing Eloquent Model deserialization crashes when using Redis.

## [v1.2.2] - 2026-06-21

### Added
- **Group Filter for Roster Export**: Roster Excel exports now accurately reflect the selected "Group" filter, only including employees within that specific group.
- **Dynamic Export Subtitles**: The Roster Export Excel file now displays the selected Company and Group names directly in the header title (e.g., `Company: PT Berca | Group: IT Support`).
- **Comprehensive User Exports**: Added dynamic header titles to `UserAttendanceExport` and `UserTicketsExport`, clearly stating the Employee's Name, Period, and exact Export Date.
- **Team Ticket Workload Table**: Introduced a new breakdown table in the Public Dashboard's Ticket Overview export to show total tickets, statuses, and average resolution/response times per user.

### Changed
- **Export Styling Standardization**: Upgraded `UserAttendanceExport` and `UserTicketsExport` Excel formats to match the Roster layout, including Auto-Sizing columns, solid header colors, frozen panes, and centered alignments.
- **Top Issues Export Tweaks**: Replaced the "Total Classified Issues" metric with "Total Tickets in Period" on the Top Issues Dashboard export for better clarity.
- **Simplified Top 10 Styling**: Removed background color highlights and medal icons from the Top 10 Issues export list, reverting to a clean, professional numbered list.
- **Export Button UX**: Download buttons across the dashboard now display a spinning loading state and disable themselves during Excel generation to prevent duplicate requests.

## [v1.2.1] - 2026-06-13

### Added
- **AI Trend Search Support**: The UI Search Field now natively searches against the AI-generated `cluster_label`, allowing users to easily filter tickets by specific AI trends (e.g. "Email & Akun").
- **Interactive Trend Filtering**: Items in the Top 10 Issue Trends panel are now clickable. Clicking an issue automatically scrolls down to the ticket table and instantly searches for tickets belonging to that specific sub-cluster topic.

### Changed
- **Seamless Pagination UX**: Upgraded the Ticket Table pagination on the public dashboard to use Inertia's partial reloads (`preserveState` and `only`). Navigating between pages now seamlessly fetches only the ticket data and displays a smooth skeleton loader, preventing full-page refreshes.
- **Dashboard UI Optimization**: Redesigned the `IssueTrendPanel` into a highly compact, 1-line layout. Perfectly balanced the container heights (`360px`) to align cleanly with the Donut and Bar charts without any visual clipping.
- **Dynamic Chart Resizing**: Shrunk the Donut Chart size and implemented strict flex-box boundaries (`relative min-h-0`) to prevent `Chart.js` components from expanding beyond their layout constraints.
- **Label Formatting Integrity**: Disabled forced title-casing in `TicketTrendAnalyzer` so that dashboard trends retain their exact database casing (e.g. preserving acronyms like "MDM" or "API").
- **Explicit Category Mapping**: The AI Engine (`model.py`) now maps known keywords to broad, human-readable IT categories (e.g., "Email & Akun", "Hardware PC/Laptop") for better and larger grouping.
- **Fallback Extraction**: For unrecognized issues, the AI falls back to extracting exactly 1 top TF-IDF word to group tickets precisely.
- **AI Database Schema**: Dropped `category`/`keyword` columns in favor of `cluster_id`/`cluster_label` in `ticket_ai_predictions` via a new migration, and updated the `TicketAIPrediction` model accordingly.

### Fixed
- **Command Response Parsing**: Fixed the `ops:backfill-ai-tickets` console command to parse the updated API response keys from the AI Engine smoothly.

## [v1.2.0] - 2026-06-13

### Added
- **AI Engine Dockerization**: Introduced a `Dockerfile` for the AI Engine to enable true "Zero Touch" deployment, integrating it directly into `docker-compose.yml` within a secure, internal Docker network (no public port exposure).
- **Auto-Retrain Support**: Configured `ai-engine/retrain.py` to directly fetch completed tickets from the Laravel MySQL database using `.env` credentials, replacing the old mock-data simulation.
- **Force Re-evaluate Command**: Added a `--force` option to the `ops:backfill-ai-tickets` artisan command to safely wipe and recalculate predictions for all legacy tickets.

### Changed
- **Smarter Trend Labels**: Overhauled the Dashboard Trend logic to display highly specific combinations of `Category (Problem)` instead of letting one dominant keyword hijack the entire category.
- **Advanced Keyword Extraction**: Modified the AI keyword extractor (`model.py`) to extract up to 3 words instead of 2. Crucial problem keywords (e.g., "rusak", "error", "mati", "gagal") are now explicitly preserved rather than treated as stop words.
- **Zero-Touch Configs**: Centralized AI Engine configuration in `config/services.php`, allowing dynamic switching between `127.0.0.1` for local testing and `ai-engine` Docker DNS via `.env`.
- **Cleanup**: Removed unused dummy data generation logic from `ai-engine/train.py`.

### Fixed
- **Trend Duplicate Grouping**: Implemented an alphabetical word sorting and deduplication mechanism for AI keywords in the dashboard. Cases like "printer rusak" and "rusak printer" are now seamlessly merged into a single trend.

## [v1.1.1] - 2026-06-13

### Changed
- **Smart Analytics Stop Words**: Expanded the Indonesian stop words list (added `akses`, `login`, `notif`, etc.) to further refine the 1-word issue extraction.
- **UI Localization**: Translated the Top Issue Trends panel description to English ("Top 5 most frequent topics") for better consistency.

## [v1.1.0] - 2026-06-13

### Added
- **Top Issue Trends Panel**: Added a new panel on the Public Dashboard displaying the top 5 most frequent ticket issues using smart keyword extraction (Unigram) to identify hot topics accurately.
- **Work Group Distribution Chart**: Integrated a new colorful Bar Chart within the Active Ticket Distribution card to visualize the total number of active tickets grouped by operational work groups.
- **Enhanced Ticket Search**: The search field for tickets within a specific period (Dashboard) now supports searching by the ticket `title`, in addition to ticket number and assignee name.

### Changed
- **Dashboard Layout Optimization**: Re-aligned the layout of the Active Ticket Distribution card, minimizing white space by pushing the Donut Chart higher and adjusting the Bar Chart to fit perfectly within the available space.
- **Smart Analytics Refinement**: Updated the Ticket Trend Analyzer algorithm to extract precisely 1-word keywords (Unigrams) and improved stop-word filtering (excluding words like "cannot", "can", "unable") for more precise issue trend insights.

## [v1.0.0] - 2026-06-12

### Added
- 🚀 **Initial Release**: Perilisan perdana sistem OpsToday! Selamat datang di era operasional yang baru.
