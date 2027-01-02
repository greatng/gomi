import { t } from '../localization/i18n.ts'

export function localizedLine([speaker, text]: readonly [string, string]) {
  const key = speaker + ': ' + text
  const translated = t(key)
  const nameKey = 'Dialogue speaker: ' + speaker
  const name = t(nameKey)
  return { speaker: name === nameKey ? speaker : name, text: translated === key ? text : translated }
}

export const chapterDialogue = [
  [
    ["Hana", "I tried Grandma’s kimono on this morning. Three holes for arms, and I only brought two."],
    ["Gomi-chan", "Which hole did you leave empty?"],
    ["Hana", "I couldn’t tell. I took it off and tried again. Different hole."],
    ["Hana", "I’d love to wear it to the summer dance. Can you help clear the shrine steps while I find someone to mend it?"],
  ],
  [
    ["Ken", "Set the kimono by the till. I’ve got a sewing kit here somewhere."],
    ["Karasu", "I bought your shiny spool. I left a button on the counter."],
    ["Ken", "That’s off my cuff. What did you buy with the other one?"],
  ],
  [
    ["Aoi", "I can trace the blossoms as soon as I find the worktable."],
    ["Gomi-chan", "Which pile of milk cartons is it under?"],
    ["Aoi", "The one I keep telling people to put their milk cartons on. I see what’s happened."],
  ],
  [
    ["Miki", "The blue cotton’s in the cupboard behind the jam jars."],
    ["Gomi-chan", "Is that all from the two-for-one sale?"],
    ["Miki", "Yes. Apparently everyone gets through the second jar on the same day."],
  ],
  [
    ["Ren", "I’ll keep the kimono at the desk. Here’s your claim slip."],
    ["Gomi-chan", "What if I lose the slip?"],
    ["Ren", "I’ll give you a slip for the slip. It’s a smaller one."],
  ],
  [
    ["Yui", "Hana, your kimono’s hanging behind the stall."],
    ["Hana", "Someone pointed at a sleeve and asked for two."],
    ["Yui", "I told them there was only one left. They asked me to save it."],
  ],
  [
    ["Tetsu", "I cleared a bench for the kimono. This handheld came in with the returns."],
    ["Gomi-chan", "Does it still work?"],
    ["Tetsu", "Perfectly. I was hoping the high score got wet."],
  ],
  [
    ["Sora", "The lights blink, the egg knocks, and someone fills in a form."],
    ["Gomi-chan", "What if we hang this cotton in front of the light?"],
    ["Sora", "Worth a try. We’ve only got two forms left."],
  ],
] as const

export const journeyStory = [
  [
    [
      ["Hana", "I put a rope across the shrine steps to keep the cans out. The collection point is just below them."],
      ["Gomi-chan", "They’re queuing behind it. Shall I let them in one at a time?"],
    ],
    [
      ["Hana", "Look, that’s Grandma. See the blue patch? She always turned it toward the camera."],
      ["Gomi-chan", "I can see the patch and half your grandmother."],
    ],
    [
      ["Tea club member", "Try Ken. Your grandmother taught him to sew on a button."],
      ["Hana", "On his shirt?"],
      ["Tea club member", "On mine. I stood very still."],
    ],
    [
      ["Hana", "Hold Grandma’s kimono a second. I’ll get that wrapper."],
      ["Gomi-chan", "Karasu got it."],
      ["Hana", "Oh, good. There are six more."],
      ["Gomi-chan", "He heard ‘six.’ He’s walking away."],
    ],
    [
      ["Hana", "Grandma always stayed for the last dance. Could you take her kimono to Ken? I’d like to wear it for that one."],
      ["Gomi-chan", "I’ll carry it flat."],
      ["Hana", "Please. I’ve already put some folds in there she never taught me."],
    ],
  ],
  [
    [
      ["Ken", "Put the spool back, Karasu. You can have the button."],
      ["Karasu", "I don’t need it. Look how many your shirt still has."],
    ],
    [
      ["Tanuki", "There were two lunches. Now there’s one. A mystery."],
      ["Gomi-chan", "Is that rice on your sleeve?"],
      ["Tanuki", "Two mysteries. Busy morning."],
    ],
    [
      ["Student", "The paper club can trace the blossoms. We’ve got a great big table."],
      ["Ken", "Is that the one under the milk cartons?"],
      ["Student", "We’re fairly sure."],
    ],
    [
      ["Ken", "Every stitch pulls the tear wider. It needs a patch."],
      ["Gomi-chan", "How much wider?"],
      ["Ken", "Tell me when you want me to stop showing you."],
    ],
    [
      ["Ken", "The spool’s back in the sewing kit. I put the button in too."],
      ["Gomi-chan", "Don’t you want it back?"],
      ["Ken", "Leave it. I’ve got one cuff set to summer."],
    ],
  ],
  [
    [
      ["Aoi", "Cover the newspaper, quick. The tracing paper’s in one of the bundles."],
      ["Gomi-chan", "Which one?"],
      ["Aoi", "The one I didn’t label because I was holding it at the time."],
    ],
    [
      ["Milk monitor", "Can I measure the stack before the truck takes it?"],
      ["Aoi", "You already measured it."],
      ["Milk monitor", "I’ve added two cartons. Please amend the record."],
    ],
    [
      ["Aoi", "The press is out. While we wait, try on this paper sleeve."],
      ["Gomi-chan", "Both my arms fit."],
      ["Aoi", "Separately?"],
      ["Gomi-chan", "I had them separate when I started."],
    ],
    [
      ["Aoi", "I’ve traced around the tear. We need cloth that can take a stitch."],
      ["Classmate", "Miki wraps gift baskets in thick blue cotton. My mum still has ours."],
      ["Gomi-chan", "The cotton?"],
      ["Classmate", "Yes. Apparently if you undo the knot very slowly, it’s two gifts."],
    ],
    [
      ["Aoi", "I drew a little flower where the patch goes."],
      ["Gomi-chan", "On the sheet with all the flowers?"],
      ["Aoi", "I’ll draw a very big arrow."],
    ],
  ],
  [
    [
      ["Miki", "If you find a jar with a gold lid, that one’s mine."],
      ["Gomi-chan", "There are four."],
      ["Miki", "Start with the two I can account for."],
    ],
    [
      ["Miki", "The rinse water’s filling. I might be able to squeeze past the bottle rack while we wait."],
      ["Gomi-chan", "Can you see the cupboard?"],
      ["Miki", "Yes. It’s got a sign asking us to keep the aisle clear."],
    ],
    [
      ["Miki", "The blue checks look lovely between the blossoms. Shall I cut an extra strip?"],
      ["Gomi-chan", "Please. Hana has another elbow."],
      ["Miki", "They usually do."],
    ],
    [
      ["Miki", "I’ll hold the kimono here till the floor dries."],
      ["Tanuki", "Could you hold my groceries too?"],
      ["Miki", "You just dropped them."],
      ["Tanuki", "Oh, good. I hate having to explain which ones are mine."],
    ],
    [
      ["Miki", "Yui can fit the sleeve at the festival. I drew the way to the station on a receipt."],
      ["Gomi-chan", "Does the dotted line mean turn left?"],
      ["Miki", "That’s twelve yen off. Turn left at the tax."],
    ],
  ],
  [
    [
      ["Ren", "The truck’s here for the first can. I’ll keep your bundle behind the window."],
      ["Gomi-chan", "Is it safe there?"],
      ["Ren", "Very. We’ve had a tuba back here since April."],
    ],
    [
      ["Ren", "One kimono. Would you happen to be missing a sock as well?"],
      ["Gomi-chan", "No."],
      ["Ren", "Good. That’s the right answer. We’ve had six people try it on."],
    ],
    [
      ["Gomi-chan", "Miki’s blue cotton and Aoi’s pattern are both here. The string’s come loose."],
      ["Ren", "I’ll tie a luggage knot. You pull the short end."],
      ["Gomi-chan", "They’re both short now."],
      ["Ren", "I’ll untie it and do a bow."],
    ],
    [
      ["Ren", "I moved the kimono. The passengers were starting to queue behind it."],
      ["Karasu", "Were they queuing for the bento?"],
      ["Ren", "There’s a queue for that too."],
      ["Karasu", "There is now. I’m first."],
    ],
    [
      ["Ren", "There’s an empty seat for the kimono. Lay it flat so it won’t crease."],
      ["Gomi-chan", "What if somebody wants to sit?"],
      ["Ren", "Ask them to hold it flat. Anyone who says yes gets the seat."],
    ],
  ],
  [
    [
      ["Hana", "Miki found the same blue as Grandma’s patch."],
      ["Gomi-chan", "She sent enough for both elbows."],
      ["Hana", "Can you say that somewhere the other elbow can’t hear you?"],
    ],
    [
      ["Yui", "Hold your arm up while I pin it. Gomi-chan, can you clear those returns?"],
      ["Hana", "Someone just waved back."],
      ["Yui", "If they wave again, ask them to hold your other sleeve."],
    ],
    [
      ["Hana", "There it goes. That was the small arm movement."],
      ["Factory worker", "I can reinforce the seam tonight. Send it with the last load."],
      ["Hana", "I’ll stop here. The next movement’s bigger."],
    ],
    [
      ["Yui", "Borrow my sash. You can still join the dance."],
      ["Hana", "Which line should I join?"],
      ["Yui", "Follow the woman who looks like she knows. She follows me. We sort it out by the second verse."],
    ],
    [
      ["Hana", "Once the drums started, I forgot what I was wearing."],
      ["Gomi-chan", "How did the big arm movement go?"],
      ["Hana", "Both arms. At exactly the time I’d arranged with them."],
    ],
  ],
  [
    [
      ["Tetsu", "The clean bench has a cloth over it."],
      ["Gomi-chan", "They all have cloths."],
      ["Tetsu", "The cloth’s clean too. I’ll point."],
    ],
    [
      ["Gomi-chan", "The press has stopped."],
      ["Tetsu", "That’s fine. I sew by hand."],
      ["Gomi-chan", "Does anyone sew with the press?"],
      ["Tetsu", "We got halfway through a handkerchief once."],
    ],
    [
      ["Tetsu", "I’ve pulled on both seams. Tell Hana she can do the big movement."],
      ["Gomi-chan", "What was that blue flash?"],
      ["Tetsu", "The lab. They asked if we’d noticed it. I’ve been waiting for a gap so I can answer."],
    ],
    [
      ["Sora", "The egg knocks every time the lights flash. Have you got cloth I can hang outside the pod?"],
      ["Tetsu", "A clean strip of the blue cotton. I was saving it for Hana’s other elbow."],
      ["Sora", "Can her elbow wait until morning?"],
    ],
    [
      ["Tetsu", "Take the cotton to Sora. I’ll put the kimono in the cupboard until Hana comes."],
      ["Gomi-chan", "Which shelf?"],
      ["Tetsu", "I’ve cleared it a whole shelf. That’s the closest we get to a presentation box."],
    ],
  ],
  [
    [
      ["Sora", "Hold it there, outside the glass. The knocking’s slowing down."],
      ["Gomi-chan", "Maybe it’s tired."],
      ["Sora", "Oh. I had a much longer theory."],
    ],
    [
      ["Sora", "Pass me a clip. I’ll hang the cotton while you sort the samples."],
      ["Gomi-chan", "Which side goes toward the egg?"],
      ["Sora", "The good side. It’s the first thing we’ve let it decorate."],
    ],
    [
      ["Sora", "It tapped twice. I tapped twice back and it went quiet."],
      ["Gomi-chan", "Is that in the manual?"],
      ["Sora", "It will be on Monday."],
    ],
    [
      ["Sora", "I’ll stay by the egg. Can you clear the last bench before the pulse?"],
      ["Gomi-chan", "You’re whispering."],
      ["Sora", "I know. I just whispered at the alarm."],
    ],
    [
      ["Gomi-chan", "The egg slept right through it. Sora’s keeping the cotton up."],
      ["Hana", "Look. I stitched a little egg beside Grandma’s patch."],
      ["Gomi-chan", "Will people see it when you dance?"],
      ["Hana", "When I do the big movement."],
    ],
  ],
] as const
