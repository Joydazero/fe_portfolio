import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import MainPage from './MainPage';

const renderMainPage = () => render(<MemoryRouter><MainPage /></MemoryRouter>);

describe('MainPage', () => {
    it('renders crafting experiences text', () => {
        renderMainPage();
        expect(screen.getByText(/CRAFTING/i)).toBeInTheDocument();
        expect(screen.getByText(/EXPERIENCES/i)).toBeInTheDocument();
    });

    it('links to the projects page', () => {
        renderMainPage();
        expect(screen.getByRole('link', { name: /view projects/i })).toHaveAttribute('href', '/projects');
    });
});
