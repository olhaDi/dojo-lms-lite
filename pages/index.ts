/**
 * Public entry point of the page objects: import them from '@pages',
 * not from each file. Locators classes are not exported: they are
 * internal to their page. Files inside pages/ import each other directly
 * (./CoursePage), never through this file, to avoid circular imports.
 */

// Pages
export { AdminCoursePage } from './AdminCoursePage';
export { AdminCoursesPage } from './AdminCoursesPage';
export { CoursePage } from './CoursePage';
export { CoursesPage } from './CoursesPage';
export { DashboardPage } from './DashboardPage';
export { LearnPage } from './LearnPage';
export { SignInPage } from './SignInPage';
export { SignUpPage } from './SignUpPage';

// Components
export { ConfirmDialog } from './components/ConfirmDialog';
export { ExerciseCard } from './components/ExerciseCard';
export { Header } from './components/Header';
export { StudentsPanel } from './components/StudentsPanel';
