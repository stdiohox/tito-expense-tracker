/*
 * Quotes for the "What people say" onboarding screen.
 *
 * PLACEHOLDERS: these are sample lines, not real reviews, and each card shows a "Sample quote" label
 * while `placeholder` is true. Before launch, replace them with real quotes from Tito Finance web
 * app users, used with their permission (their words, first name and, if they agree, city), and set
 * `placeholder: false`. Shipping invented reviews as real ones breaks App Store and Play rules and
 * consumer law (tasks/todo.md).
 */

export type Testimonial = { quote: string; name: string; place: string; placeholder: boolean };

export const TESTIMONIALS: readonly Testimonial[] = [
  { quote: 'A real user’s words about logging spending go here.', name: 'First name', place: 'City', placeholder: true },
  { quote: 'A real user’s words about seeing their month at a glance go here.', name: 'First name', place: 'City', placeholder: true },
  { quote: 'A real user’s words about budgets that help, not nag, go here.', name: 'First name', place: 'City', placeholder: true },
];
