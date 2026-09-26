import type { StaticImageData } from 'next/image';
import alpenglow from '@/assets/photos/alpenglow.jpg';
import amaDablamClouds from '@/assets/photos/ama-dablam-clouds.jpg';
import amaDablamValley from '@/assets/photos/ama-dablam-valley.jpg';
import amaDablam from '@/assets/photos/ama-dablam.jpg';
import annapurnaGolden from '@/assets/photos/annapurna-golden.jpg';
import annapurnaSunset from '@/assets/photos/annapurna-sunset.jpg';
import annapurnaTrail from '@/assets/photos/annapurna-trail.jpg';
import annapurnaTrekker from '@/assets/photos/annapurna-trekker.jpg';
import bhaktapurNight from '@/assets/photos/bhaktapur-night.jpg';
import bhaktapurNyatapola from '@/assets/photos/bhaktapur-nyatapola.jpg';
import bhaktapurSquare from '@/assets/photos/bhaktapur-square.jpg';
import boudhanathEyes from '@/assets/photos/boudhanath-eyes.jpg';
import boudhanath from '@/assets/photos/boudhanath.jpg';
import bungeeGorge from '@/assets/photos/bungee-gorge.jpg';
import chitwanCanoe from '@/assets/photos/chitwan-canoe.jpg';
import chitwanRhino from '@/assets/photos/chitwan-rhino.jpg';
import chitwanSafari from '@/assets/photos/chitwan-safari.jpg';
import climbersRidge from '@/assets/photos/climbers-ridge.jpg';
import climbersSnow from '@/assets/photos/climbers-snow.jpg';
import everestGolden from '@/assets/photos/everest-golden.jpg';
import everestView from '@/assets/photos/everest-view.jpg';
import gokyoLake from '@/assets/photos/gokyo-lake.jpg';
import himalayaPanorama from '@/assets/photos/himalaya-panorama.jpg';
import himalayaSunburst from '@/assets/photos/himalaya-sunburst.jpg';
import himalayanYak from '@/assets/photos/himalayan-yak.jpg';
import holiFestival from '@/assets/photos/holi-festival.jpg';
import hotelRoomView from '@/assets/photos/hotel-room-view.jpg';
import infinityPool from '@/assets/photos/infinity-pool.jpg';
import khumbuPorters from '@/assets/photos/khumbu-porters.jpg';
import khumbuStupa from '@/assets/photos/khumbu-stupa.jpg';
import lumbiniMayadevi from '@/assets/photos/lumbini-mayadevi.jpg';
import lumbiniMonks from '@/assets/photos/lumbini-monks.jpg';
import lumbiniPeacePagoda from '@/assets/photos/lumbini-peace-pagoda.jpg';
import luxurySuite from '@/assets/photos/luxury-suite.jpg';
import machapuchareFlags from '@/assets/photos/machapuchare-flags.jpg';
import manangValley from '@/assets/photos/manang-valley.jpg';
import momoPlatter from '@/assets/photos/momo-platter.jpg';
import mountainRoad from '@/assets/photos/mountain-road.jpg';
import mountainTeahouse from '@/assets/photos/mountain-teahouse.jpg';
import muleCaravan from '@/assets/photos/mule-caravan.jpg';
import mustangCaves from '@/assets/photos/mustang-caves.jpg';
import mustangChorten from '@/assets/photos/mustang-chorten.jpg';
import mustangValley from '@/assets/photos/mustang-valley.jpg';
import namcheBazaar from '@/assets/photos/namche-bazaar.jpg';
import oneHornedRhino from '@/assets/photos/one-horned-rhino.jpg';
import paraglidingAnnapurna from '@/assets/photos/paragliding-annapurna.jpg';
import paraglidingTandem from '@/assets/photos/paragliding-tandem.jpg';
import patanDurbar from '@/assets/photos/patan-durbar.jpg';
import phewaBoats from '@/assets/photos/phewa-boats.jpg';
import phewaLake from '@/assets/photos/phewa-lake.jpg';
import planeWingDawn from '@/assets/photos/plane-wing-dawn.jpg';
import pokharaAerial from '@/assets/photos/pokhara-aerial.jpg';
import pokharaParagliders from '@/assets/photos/pokhara-paragliders.jpg';
import prayerWheels from '@/assets/photos/prayer-wheels.jpg';
import raftingAction from '@/assets/photos/rafting-action.jpg';
import raftingGorge from '@/assets/photos/rafting-gorge.jpg';
import rhododendronMachapuchare from '@/assets/photos/rhododendron-machapuchare.jpg';
import seaOfClouds from '@/assets/photos/sea-of-clouds.jpg';
import snowTrek from '@/assets/photos/snow-trek.jpg';
import swayambhuNight from '@/assets/photos/swayambhu-night.jpg';
import swayambhunath from '@/assets/photos/swayambhunath.jpg';
import thamelNight from '@/assets/photos/thamel-night.jpg';
import thamelStreet from '@/assets/photos/thamel-street.jpg';
import tiharDiyo from '@/assets/photos/tihar-diyo.jpg';
import tilichoLake from '@/assets/photos/tilicho-lake.jpg';

/**
 * Curated Nepal photography, served through next/image. Static imports give every
 * file a content-hashed URL (cached for a year) and a build-time blur placeholder.
 *
 * All photos come from Unsplash (https://unsplash.com/license): free for commercial
 * use, no attribution required. Photographer names are kept for credit lines.
 *
 * Import this registry from Server Components only — pulling it into a client
 * bundle would ship the metadata for every photo. Pass the photos a client
 * component needs down as props instead.
 */
export interface Photo {
  src: StaticImageData;
  alt: string;
  credit: string;
}

export const photos = {
  alpenglow: { src: alpenglow, alt: "Snow peaks glowing pink at dusk above the Nepal Himalaya", credit: "Parth Savani" },
  amaDablamClouds: { src: amaDablamClouds, alt: "Ama Dablam rising through clouds in the Everest region", credit: "Ben Lowe" },
  amaDablamValley: { src: amaDablamValley, alt: "Ama Dablam towering over the Khumbu valley", credit: "Rohit Tandon" },
  amaDablam: { src: amaDablam, alt: "The sharp summit ridge of Ama Dablam", credit: "Martin Jernberg" },
  annapurnaGolden: { src: annapurnaGolden, alt: "Annapurna South lit gold against a bright evening sky", credit: "Azin Javadzadeh" },
  annapurnaSunset: { src: annapurnaSunset, alt: "Annapurna South glowing at sunset above dark foothills", credit: "Jonny James" },
  annapurnaTrail: { src: annapurnaTrail, alt: "Trekkers crossing a green meadow below the Annapurna range", credit: "Giacomo Berardi" },
  annapurnaTrekker: { src: annapurnaTrekker, alt: "A trekker walking a grassy trail toward Annapurna peaks", credit: "Lê Tân" },
  bhaktapurNight: { src: bhaktapurNight, alt: "Pagoda temple in Bhaktapur Durbar Square at blue hour", credit: "Raimond Klavins" },
  bhaktapurNyatapola: { src: bhaktapurNyatapola, alt: "The five-tiered Nyatapola temple in Bhaktapur", credit: "Raimond Klavins" },
  bhaktapurSquare: { src: bhaktapurSquare, alt: "Visitors in Bhaktapur Durbar Square among historic temples", credit: "Aaditya Shah" },
  boudhanathEyes: { src: boudhanathEyes, alt: "Golden spire and painted eyes of Boudhanath Stupa", credit: "Paarth Sigdel" },
  boudhanath: { src: boudhanath, alt: "Boudhanath Stupa draped in prayer flags, Kathmandu", credit: "Jochen van Wylick" },
  bungeeGorge: { src: bungeeGorge, alt: "Bungee jumper diving toward a river in a forested gorge", credit: "bijesh regmi" },
  chitwanCanoe: { src: chitwanCanoe, alt: "Dugout canoe safari on a calm river in Chitwan", credit: "Kasara chitwan" },
  chitwanRhino: { src: chitwanRhino, alt: "Greater one-horned rhino in tall grass, Chitwan National Park", credit: "Kedar Bhusal" },
  chitwanSafari: { src: chitwanSafari, alt: "Safari jeep and rhino on a forest track in Chitwan", credit: "Geetangey" },
  climbersRidge: { src: climbersRidge, alt: "Roped climbers silhouetted on a snowy mountain ridge", credit: "Matej Drha" },
  climbersSnow: { src: climbersSnow, alt: "Two mountaineers crossing a high snowfield", credit: "Mark Fletcher-Brown" },
  everestGolden: { src: everestGolden, alt: "Himalayan summit catching golden light through clouds", credit: "Sylwia Bartyzel" },
  everestView: { src: everestView, alt: "Buddhist stupa and prayer flags before the Everest massif", credit: "Sebastian Pena Lambarri" },
  gokyoLake: { src: gokyoLake, alt: "Turquoise Gokyo lake beside the Ngozumpa glacier", credit: "James  Chou" },
  himalayaPanorama: { src: himalayaPanorama, alt: "The Himalayan range above layered foothills at sunset", credit: "Avel Chuklanov" },
  himalayaSunburst: { src: himalayaSunburst, alt: "Sun bursting over snow peaks in the high Himalaya", credit: "Toomas Tartes" },
  himalayanYak: { src: himalayanYak, alt: "Long-haired yak on a ridge below snowy peaks", credit: "Sanjay Hona" },
  holiFestival: { src: holiFestival, alt: "Smiling child covered in Holi festival colours", credit: "Ravi Sharma" },
  hotelRoomView: { src: hotelRoomView, alt: "Guest gazing at snow-capped mountains from a hotel room", credit: "sayan Nath" },
  infinityPool: { src: infinityPool, alt: "Hillside resort pool overlooking forested mountains", credit: "Dimitris Kiriakakis" },
  khumbuPorters: { src: khumbuPorters, alt: "Porters carrying loads along a rocky Khumbu trail", credit: "Sebastian Pena Lambarri" },
  khumbuStupa: { src: khumbuStupa, alt: "White stupa with prayer flags against Himalayan peaks", credit: "Sebastian Pena Lambarri" },
  lumbiniMayadevi: { src: lumbiniMayadevi, alt: "Maya Devi Temple reflected in the sacred pond at Lumbini", credit: "Prayush Poudel" },
  lumbiniMonks: { src: lumbiniMonks, alt: "Buddhist monks in saffron robes resting in Lumbini", credit: "kabita Darlami" },
  lumbiniPeacePagoda: { src: lumbiniPeacePagoda, alt: "World Peace Pagoda beyond a lily pond in Lumbini", credit: "ashok acharya" },
  luxurySuite: { src: luxurySuite, alt: "Luxury suite with a marble wall and a large window", credit: "Nusrat Ali" },
  machapuchareFlags: { src: machapuchareFlags, alt: "Prayer flags fluttering beneath Machapuchare, the Fishtail", credit: "Sanjay Hona" },
  manangValley: { src: manangValley, alt: "Hiker overlooking the Manang valley on the Annapurna Circuit", credit: "Simon English" },
  momoPlatter: { src: momoPlatter, alt: "Platter of steamed and fried momo dumplings", credit: "Abhishek Sanwa Limbu" },
  mountainRoad: { src: mountainRoad, alt: "Road curving past terraced hillsides and a village", credit: "Milan Kumar Rai" },
  mountainTeahouse: { src: mountainTeahouse, alt: "Colourful wooden teahouse lodge beneath the mountains", credit: "Pranav Ladhad" },
  muleCaravan: { src: muleCaravan, alt: "Mule caravan climbing a high Himalayan trail", credit: "simon" },
  mustangCaves: { src: mustangCaves, alt: "Ancient sky caves carved into ochre cliffs in Mustang", credit: "ashok acharya" },
  mustangChorten: { src: mustangChorten, alt: "Painted chorten in the arid landscape of Upper Mustang", credit: "Chandan Chaurasia" },
  mustangValley: { src: mustangValley, alt: "Kali Gandaki valley beneath snow peaks in Mustang", credit: "Meghraj Neupane" },
  namcheBazaar: { src: namcheBazaar, alt: "Namche Bazaar village beneath snow-capped peaks", credit: "Geetangey" },
  oneHornedRhino: { src: oneHornedRhino, alt: "Greater one-horned rhino browsing on leaves", credit: "Martijn Vonk" },
  paraglidingAnnapurna: { src: paraglidingAnnapurna, alt: "Paraglider soaring in front of the Annapurna range", credit: "Mamun Srizon" },
  paraglidingTandem: { src: paraglidingTandem, alt: "Paragliding pilot flying high above the Pokhara valley", credit: "Sergey Pakhomov" },
  patanDurbar: { src: patanDurbar, alt: "Temples of Patan Durbar Square under a blue sky", credit: "Sujitabh Chaudhary" },
  phewaBoats: { src: phewaBoats, alt: "Colourful wooden boats moored on Phewa Lake, Pokhara", credit: "Paul Raillard" },
  phewaLake: { src: phewaLake, alt: "Rowing boat on Phewa Lake with the Annapurna range behind", credit: "Jeevan Katel" },
  planeWingDawn: { src: planeWingDawn, alt: "Aircraft wing over snow-covered mountains at dawn", credit: "Elizabeth Camp" },
  pokharaAerial: { src: pokharaAerial, alt: "Aerial view of Phewa Lake and Pokhara", credit: "shepherd" },
  pokharaParagliders: { src: pokharaParagliders, alt: "Paragliders drifting over Phewa Lake, Pokhara", credit: "Kaushal Subedi" },
  prayerWheels: { src: prayerWheels, alt: "Row of bronze prayer wheels beneath prayer flags", credit: "Tim van Kempen" },
  raftingAction: { src: raftingAction, alt: "Rafting team paddling through white-water rapids", credit: "Jackalope West" },
  raftingGorge: { src: raftingGorge, alt: "Raft running a rapid in a steep river gorge", credit: "Chandan Chaurasia" },
  rhododendronMachapuchare: { src: rhododendronMachapuchare, alt: "Red rhododendron blossoms framing a snow peak", credit: "Sylwia Bartyzel" },
  seaOfClouds: { src: seaOfClouds, alt: "Viewing tower above a sea of clouds at sunrise", credit: "Rahul Lal" },
  snowTrek: { src: snowTrek, alt: "Trekker crossing a snowy valley toward high peaks", credit: "Himalayan Ecological Trekking" },
  swayambhuNight: { src: swayambhuNight, alt: "Swayambhunath Stupa lit up above Kathmandu at night", credit: "Jochen van Wylick" },
  swayambhunath: { src: swayambhunath, alt: "Swayambhunath Stupa and shrines at golden hour", credit: "Meghraj Neupane" },
  thamelNight: { src: thamelNight, alt: "Neon signs on a narrow street in Thamel, Kathmandu", credit: "Chintan Gohil" },
  thamelStreet: { src: thamelStreet, alt: "Busy market street in Kathmandu", credit: "Laurentiu Morariu" },
  tiharDiyo: { src: tiharDiyo, alt: "Oil lamps glowing during Tihar, the festival of lights", credit: "Anton Acosta" },
  tilichoLake: { src: tilichoLake, alt: "Tilicho Lake surrounded by snow-covered mountains", credit: "Arun Ghimire" },
} satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof photos;
