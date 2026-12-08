import type { Who } from './rig';

export interface CastMember {
  name: string;
  role: string;
  line: string;
  habit: string;
}

/** Who they are, in one line each. Shown when someone taps a character. */
export const CAST: Record<Who, CastMember> = {
  alice: {
    name: 'Алиса',
    role: 'доказывает',
    line: 'Знает секрет и не отправляет его никому. Хочет убедить Боба, не называя секрет.',
    habit: 'Двигается плавно, рука догоняет жест. Часто моргает.',
  },
  bob: {
    name: 'Боб',
    role: 'проверяет',
    line: 'Верит только расчёту. Видит всё, что на линии, но не секрет.',
    habit: 'Короткие ровные движения, моргает строго раз в 4 секунды. Щурится, когда сомневается.',
  },
  eve: {
    name: 'Ева',
    role: 'подслушивает',
    line: 'Записывает каждое слово на линии. Хочет выдать себя за Алису.',
    habit: 'Почти не двигается. Зрачок всё время следит за числами.',
  },
};
