
export interface Lesson {
  lesson_number: string;
  lesson_title: string;
  script_length_minutes: string;
}

export interface Section {
  section_key: string;
  lessons: Lesson[];
}

export interface Module {
  module_key: string;
  description: string;
  sections: Section[];
}

export interface CourseMetadata {
  course_title: string;
  course_description: string;
  specialty_field: string;
  avatar: string;
  profession: string;
  deliverable: string;
  primary_goal: string;
  tone_of_voice: string;
}

export interface CourseStructure {
  course_metadata: CourseMetadata;
  course_structure: Module[];
}
