// Seeds 8 realistic, approved campaigns — one per category — under the demo creator,
// so the Explore page has something to show right away. Run: npm run seed:campaigns
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { connectDB, closeDB, query, withTransaction } from "./config/db.js";
import { resolveCategoryId } from "./utils/dbHelpers.js";

dotenv.config();

const CREATOR_EMAIL = "demo.creator@founded.app";
const CREATOR_NAME = "Demo Creator";
const DEMO_PASSWORD = "Demo@1234";

const daysFromNow = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

const campaigns = [
  {
    campaign_title: "Open-Source Air Quality Sensors for Classrooms",
    category: "Technology",
    campaign_story:
      "We're building a low-cost, open-source air quality sensor kit that public schools can assemble themselves for under $15 per unit. The kits log CO2, particulate matter, and humidity, and feed the data into a free classroom dashboard so teachers can time window-opening breaks around pollution spikes. All hardware designs, firmware, and the dashboard code will be released under an open license so any school district can replicate the project without paying us anything.",
    funding_goal: 1800,
    minimum_Contribution: 10,
    reward_info: "Backers get early access to the sensor firmware repo, a build-log newsletter, and their name listed in the open-source project credits.",
    campaign_image_url: "https://picsum.photos/seed/founded-tech/900/600",
    amount_raised: 640,
    deadline: daysFromNow(52),
  },
  {
    campaign_title: "A Mural for the Riverside Underpass",
    category: "Art",
    campaign_story:
      "The pedestrian underpass connecting Riverside Park to the old mill district has been bare concrete for a decade. We've partnered with three local artists to design and paint a 120-foot mural depicting the neighborhood's history — from the mill workers of the 1920s to today's community gardens. Funds cover paint, scaffolding rental, and a small stipend for each artist so this doesn't come entirely out of pocket.",
    funding_goal: 1200,
    minimum_Contribution: 5,
    reward_info: "Every backer's name goes on a small plaque at the mural's entrance. $50+ backers get a signed print of the final design.",
    campaign_image_url: "https://picsum.photos/seed/founded-art/900/600",
    amount_raised: 305,
    deadline: daysFromNow(38),
  },
  {
    campaign_title: "Rebuilding the Eastside Library Reading Room",
    category: "Community",
    campaign_story:
      "Eastside Community Library's children's reading room has had the same worn carpet and broken shelving since 1998. This campaign funds new shelving, floor repairs, and a small reading nook with cushioned seating, built and installed by volunteer carpenters from the neighborhood association. The library stays open and free to the public throughout construction.",
    funding_goal: 2500,
    minimum_Contribution: 10,
    reward_info: "Backers get a shoutout on the library's donor wall, and $25+ backers can dedicate a shelf plaque to someone of their choosing.",
    campaign_image_url: "https://picsum.photos/seed/founded-community/900/600",
    amount_raised: 1120,
    deadline: daysFromNow(45),
  },
  {
    campaign_title: "Mobile Dental Clinic for Rural Villages",
    category: "Health",
    campaign_story:
      "We run a volunteer dental team that already treats patients for free two weekends a month, but we're limited to wherever we can borrow a room. This campaign funds a used van conversion into a mobile dental unit — a portable chair, sterilization equipment, and basic diagnostic tools — so we can reach the three surrounding villages that currently have no dental access within 40km.",
    funding_goal: 4000,
    minimum_Contribution: 15,
    reward_info: "Quarterly impact reports showing patients treated and villages reached. No physical rewards — every credit goes toward equipment.",
    campaign_image_url: "https://picsum.photos/seed/founded-health/900/600",
    amount_raised: 2150,
    deadline: daysFromNow(60),
  },
  {
    campaign_title: "Debut Album With a 12-Piece Youth Orchestra",
    category: "Music",
    campaign_story:
      "Our youth orchestra has been rehearsing an original six-piece suite written by our 17-year-old composer-in-residence. This campaign covers three days of studio time, a sound engineer, and pressing the first run of physical CDs and vinyl. Every musician is under 19, and all proceeds after costs go back into instrument scholarships for next year's members.",
    funding_goal: 1500,
    minimum_Contribution: 10,
    reward_info: "$15+ gets a digital download on release day. $40+ gets a signed CD. $75+ gets a signed vinyl pressing (limited to 100).",
    campaign_image_url: "https://picsum.photos/seed/founded-music/900/600",
    amount_raised: 890,
    deadline: daysFromNow(30),
  },
  {
    campaign_title: "Coding Bootcamp Scholarships for First-Gen Students",
    category: "Education",
    campaign_story:
      "We run a 12-week evening coding bootcamp aimed at first-generation college students who can't afford the $2,000 tuition most bootcamps charge. This campaign funds five full scholarships for the next cohort, covering tuition, a laptop loan program, and transit stipends so cost never becomes the reason someone drops out halfway through.",
    funding_goal: 3000,
    minimum_Contribution: 10,
    reward_info: "Backers get a seat at the cohort's final demo night (in-person or streamed) and a short bio in the program's annual report.",
    campaign_image_url: "https://picsum.photos/seed/founded-education/900/600",
    amount_raised: 1475,
    deadline: daysFromNow(55),
  },
  {
    campaign_title: "Restoring Native Mangroves Along the Coast",
    category: "Environment",
    campaign_story:
      "Storm surge erosion has stripped nearly two kilometers of coastline of its native mangrove cover over the last decade, threatening three fishing villages downstream. We're organizing community planting days to restore 5,000 mangrove saplings this season, sourced from a native nursery, with local fishers paid a small stipend to help plant and monitor survival rates.",
    funding_goal: 2200,
    minimum_Contribution: 10,
    reward_info: "Every $20 plants roughly 10 saplings. Backers receive GPS coordinates and a photo of their planting plot once it's in the ground.",
    campaign_image_url: "https://picsum.photos/seed/founded-environment/900/600",
    amount_raised: 960,
    deadline: daysFromNow(48),
  },
  {
    campaign_title: "A Narrative Puzzle Game About Migration",
    category: "Games",
    campaign_story:
      "We're a two-person studio building a short narrative puzzle game following a family's journey across three generations of migration, told through environmental puzzles rather than dialogue trees. This campaign covers a composer for the original score and a narrative consultant with lived migration experience, so the story is handled with care rather than guesswork.",
    funding_goal: 2000,
    minimum_Contribution: 10,
    reward_info: "$15+ gets a Steam key at launch. $35+ gets the key plus the digital soundtrack. $60+ adds your name to the credits' supporter wall.",
    campaign_image_url: "https://picsum.photos/seed/founded-games/900/600",
    amount_raised: 430,
    deadline: daysFromNow(70),
  },
];

const run = async () => {
  await connectDB();

  await withTransaction(async (conn) => {
    let creators = await query("SELECT id FROM users WHERE email = ? LIMIT 1", [CREATOR_EMAIL], conn);
    let creatorId = creators[0]?.id;

    if (!creatorId) {
      const hashed = await bcrypt.hash(DEMO_PASSWORD, 10);
      const insertUser = await query(
        `INSERT INTO users (name, email, photo_url, password_hash, role, credits, provider, is_verified)
         VALUES (?, ?, '', ?, 'Creator', 200, 'password', TRUE)`,
        [CREATOR_NAME, CREATOR_EMAIL, hashed],
        conn
      );
      creatorId = insertUser.insertId;
      await query(
        "INSERT IGNORE INTO user_referrals (user_id, referral_code) VALUES (?, 'DEMOCRE01')",
        [creatorId],
        conn
      );
      await query(
        "INSERT IGNORE INTO creator_subscriptions (user_id, plan, status) VALUES (?, 'Free', 'inactive')",
        [creatorId],
        conn
      );
      console.log(`Created creator account: ${CREATOR_EMAIL}`);
    }

    for (const c of campaigns) {
      const categoryId = await resolveCategoryId(c.category, conn);
      const existing = await query(
        "SELECT id FROM campaigns WHERE campaign_title = ? LIMIT 1",
        [c.campaign_title],
        conn
      );

      if (existing[0]) {
        await query(
          `UPDATE campaigns
           SET creator_id = ?, category_id = ?, campaign_story = ?, funding_goal = ?,
               minimum_contribution = ?, deadline = ?, reward_info = ?, campaign_image_url = ?,
               amount_raised = ?, status = 'approved'
           WHERE id = ?`,
          [
            creatorId,
            categoryId,
            c.campaign_story,
            c.funding_goal,
            c.minimum_Contribution,
            c.deadline,
            c.reward_info,
            c.campaign_image_url,
            c.amount_raised,
            existing[0].id,
          ],
          conn
        );
        console.log(`Updated: ${c.campaign_title}`);
      } else {
        await query(
          `INSERT INTO campaigns (
             creator_id, category_id, campaign_title, campaign_story, funding_goal,
             minimum_contribution, deadline, reward_info, campaign_image_url, amount_raised, status
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved')`,
          [
            creatorId,
            categoryId,
            c.campaign_title,
            c.campaign_story,
            c.funding_goal,
            c.minimum_Contribution,
            c.deadline,
            c.reward_info,
            c.campaign_image_url,
            c.amount_raised,
          ],
          conn
        );
        console.log(`Created: ${c.campaign_title}`);
      }
    }
  });

  console.log("\nDone — 8 approved campaigns are ready under demo.creator@founded.app");
  await closeDB();
  process.exit(0);
};

run().catch(async (err) => {
  console.error(err);
  await closeDB().catch(() => {});
  process.exit(1);
});
