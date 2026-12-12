# Reflection

I built a job application tracker which was what I originally proposed. Nothing really changed in the scope other than adding a few pages to separate the calendar and applications. This helped as a way to keep a distinct difference in what was being looked at.

I learned that the 3 all connect really well together. I oringally did not have much experience in any of these, but through the notes in class and working on this project, I feel very condfident in these skills.

Orignally, clicking a day highlighted the cell and left the list on the right showing upcoming events. In `CalendarView` that list was built with `isUpcoming` and a show-all toggle, and the selected day was not part of the filter. I replaced it with `selectedDayEvents`, which keeps only events whose date matches the clicked day, and `selectDay` updates the date and the open event together. An empty day now shows an empty list. Opening an event from the dashboard uses the same path through the `event` query.

Interviews and follow-ups are their own `events` table, because one role can have a phone screen, a final round, and a later follow-up. `application_id` uses `ON DELETE CASCADE`, so deleting an application removes its events in the database. Status is text checked against a fixed list in `validate.js`. A new stage means editing the form and the validator. A lookup table would have been more flexible, and it would have been extra machinery for six values already listed in `mockData.js`. Settings is one row whose id must be 1, because this version has no users table.

As for my AI usage, I did not have much understanding of how database connections worked with React or really html/js, so AI was a helper there for me as I am used to using Blazor for those. I also did not know how to design a calender component that was consistent with showing the day of the week accurate to the months days. Other than that, a lot of the code for this I already had versions of on other projects that I had worked on so it was simply just copying and pasting those in and then tweaking them a bit.

I tested add, edit, status change, follow-up, delete, and refresh locally and on the live site. I made sure that all of the data saves upon refresh as well as filters on tables. 

With my time management, I was somwehat ahead on what I needed to have done for each project check. That helped me stay ahead whenever it came to the next deadline and get started on what needed completed next. At the beginning I had a lot of the screens ready and looking how I wanted them to look, but designing the databas and everything else second made it more difficult to understand where the data should lie within a table and if I needed multiple tables. Next time I would create the tables first that way it was easier to design the table fields and everythig that was necessary to be there.

With 4 more weeks I would make this app completely responsive for mobile. I would like to actually use this in real world scenarios and think it could be really helpful. I'd also like to add in the function of emailing reminders to the user.
