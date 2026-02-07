# A 50/30/20 App Proof of Concept
## Overview
50/30/20 budgeting is a budget methodology whereby total after tax income for a household is split into 3 buckets each representing a total percentage of said income. The 50  bucket is for needs including food, clothing, cost of living (mortgage or rent), utilities (gas, electricity, water, sewage, etc) the 30 bucket is for wants this is including things like meals out, drinks, toys, etc, and the 20 is to be allocated toward savings.

This application should be a web application that supports the creation and maintenance of a 50/30/20 budget, it should be able to be run locally for testing purposes but ultimately hosted on a web server or similar for remote access. Most 50/30/20 applications assume you pay from a checking account but what differentiates this one, among other things, is that it understands and accounts for the fact that some people do all their spending using revolving credit and pay off that revolving credit on a monthly basis. This application will need to track spend on a per credit card basis and allow it to be categorized not only into the 50/30/20 buckets and their constituent subcategories but also by credit card to maintain a running total per card over time.

This applucation should have provisions for savings buckets that are contributed to over time, many months, and from which spend can be pulled (for example, we contribute to a travel budget over the course of several months and then buy plane tickets, the expense should be able to be pulled from the savings budget and not from the standard monthly 50/30/20).

This application should have provisions for reducing the size of either the savings or want bucket when the 50 (need) exceeds 50% of of the monthly income.

# Requirements
- This application must have a ledger into which a user can enter expenses.
-- This ledger must have record attributes for date, vendor, amount, category, purchase method (credit card, checking etc)
- This application must have a means by which to add categories and tie them up to 50, 30 or 20
- This application must have a means by which to add purchase methods
- This application must have a process by which, at the end of a given month surplusses in the 50, 30 or 20 are identified for the user and the user is presented with options for how to dispose of those surplusses (either as savings or into special budgets)
- This application must have a means by which to create special budgets
-- Special budgets must be able to be named
-- Special budgets must be able to be defined as either ongoing or specific to a purpose (IE, this is our general clothing fund vs this is our specific budget for Disneyland 2026)
-- Special budgets must be able to be closed out and, if they have a surplus, for that surplus to be allocated elsewhere
- This application must have dashboards for each month
-- The montly dashboards should show the status of each bucket
- This application must have dashboards for each special budget
- This application must have dashboards for each purchase method

# Design
The web app needs to use open source components in the vein of vue.js or the like which are aesthetically pleasing and suited to charts and graphs, ledgers, buttons, dashboards etc


