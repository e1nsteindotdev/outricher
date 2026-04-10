the workflow :
1. status == IDLE -> make status PROCESSING -> continue.
2. doesn't have parent that is not scheduled -> continue.
3. check if filled, if not fill it.
4. validation status == PENDING -> validate
5. if VALIDATED -> scrape + insert children -> schedule -> make status FINISHED

-- NOTE: if the workflow is interrupted at any point in the middle, make sure to turn the status IDLE again.



functions used in the workflow: 
- classic convex update function (convex)
- fill information (scraper)
    . by fill we mean get the bio, followers/follwing count, links in bio, last update post ....
- validate (convex + ai)
    . check if is coach in order to message him.
- insert children (scraper + convex)
    . scrape the followings and suggested accounts list and insert them in convex
 
