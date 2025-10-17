export interface ProfileDesign {
    layout?: Layout;
    content?: Content;
    engagement?: Engagement;
    interactive?: Interactive;
  }
  
  export interface Layout {
    banner?: string;
    theme?: string;
    font?: string;
  }
  
  export interface Content {
    slogan?: string;
    skills?: string[];
    certifications?: Certification[];
    awards?: Award[];
    introVideo?: string;
  }
  
  export interface Certification {
    title: string;
    year: string;
    organization: {
      id: string;
      label: string;
    };
  }
  
  export interface Award {
    title: string;
    year: string;
  }
  
  export interface Engagement {
    highlightReview?: string;
    callToAction?: string;
  }
  
  export interface Interactive {
    faq?: FAQ[];
    approach?: string;
  }
  
  export interface FAQ {
    id: string;
    question: string;
    answer: string;
    displayOrder: number;
  }
  