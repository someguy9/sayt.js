declare function sayt(input: HTMLInputElement, options: sayt.Options): sayt.Instance;

declare namespace sayt {
    interface Item {
        title?: string;
        description?: string;
        image?: string;
        url?: string;
        /** Anything else is passed through untouched, e.g. to read in onSelect. */
        [key: string]: unknown;
    }

    interface Section {
        section?: { title?: string; limit?: number | string };
        data: Item[];
    }

    interface Options {
        src: string | ((query: string) => Section[] | Promise<Section[]>);
        inputId?: string;
        classPrefix?: string;
        noResultsText?: string;
        errorText?: string;
        inputWidth?: number | null;
        minChars?: number;
        delay?: number;
        showSectionHeadings?: boolean;
        showDescription?: boolean;
        showImages?: boolean;
        highlight?: boolean;
        allowHTML?: boolean;
        includeCSS?: boolean;
        seeAllLink?: boolean | string;
        onSelect?: ((item: Item, event: MouseEvent) => void) | null;
    }

    interface Instance {
        close(): void;
        destroy(): void;
    }
}

export = sayt;
export as namespace sayt;
