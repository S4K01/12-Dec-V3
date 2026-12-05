import auditoriumHallImg from '../assets/images/ceremony_auditorium_hall_1796397948343.jpg';
import firstLectureImg from '../assets/images/memory_first_lecture_1796397949709.jpg';
import hackathonNightImg from '../assets/images/memory_hackathon_night_1796397950296.jpg';
import capstoneVictoryImg from '../assets/images/memory_capstone_victory_1796397985160.jpg';

export const EDITORIAL_MEDIA = {
  auditoriumHall: auditoriumHallImg,
  firstLecture: firstLectureImg,
  hackathonNight: hackathonNightImg,
  capstoneVictory: capstoneVictoryImg,
} as const;

const MEMORY_PHOTO_CYCLE = [
  firstLectureImg,
  hackathonNightImg,
  auditoriumHallImg,
  capstoneVictoryImg,
  hackathonNightImg,
  auditoriumHallImg,
];

/**
 * Resolves a class memory photo: if the record still points to a default graduate
 * demo SVG (or is empty), elevate it with bespoke documentary editorial photography.
 * Custom user-uploaded / CMS-edited images are always preserved.
 */
export function resolveMemoryPhoto(photoUrl: string | undefined, index: number): string {
  if (photoUrl && !photoUrl.startsWith('/assets/demo/grad_')) {
    return photoUrl;
  }
  return MEMORY_PHOTO_CYCLE[index % MEMORY_PHOTO_CYCLE.length];
}
