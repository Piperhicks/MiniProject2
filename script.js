document.addEventListener('DOMContentLoaded', () => {

    // --- DOM Element References ---
    const fileInput = document.getElementById('file-input');
    const errorMessage = document.getElementById('error-message');
    
    const filterDept = document.getElementById('filter-dept');
    const filterLevel = document.getElementById('filter-level');
    const filterCredits = document.getElementById('filter-credits');
    const filterInstructor = document.getElementById('filter-instructor');
    const sortBy = document.getElementById('sort-by');

    const courseList = document.getElementById('course-list');
    const courseDetails = document.getElementById('course-details');

    // --- Global State ---
    let allCourses = []; // Stores all Course objects from the file
    let currentCourseId = null; // Stores the ID of the currently selected course

    // === 3. Define and Use a Course Class ===
    class Course {
        constructor(data) {
            // Handle incomplete data gracefully (Requirement 6)
            this.id = data.id || 'N/A';
            this.title = data.title || 'No Title';
            this.department = data.department || 'N/A';
            this.level = data.level || 0;
            this.credits = data.credits || 0;
            // Handle null instructors (seen in courses.json)
            this.instructor = data.instructor || 'TBA'; 
            this.description = data.description || 'No description available.';
            this.semester = data.semester || 'N/A';
        }

        /**
         * Generates the HTML for the course list item.
         * (Fulfills Requirement 7: Interactive Course Details)
         */
        renderListItem() {
            const item = document.createElement('div');
            item.className = 'course-list-item';
            item.textContent = this.id;
            item.dataset.id = this.id; // Store ID for click events

            // Add click listener to show details
            item.addEventListener('click', () => {
                // Update the detail view
                courseDetails.innerHTML = this.renderDetailView();
                currentCourseId = this.id;
                
                // Update 'selected' class
                document.querySelectorAll('.course-list-item').forEach(el => {
                    el.classList.remove('selected');
                });
                item.classList.add('selected');
            });
            return item;
        }

        /**
         * Generates the HTML for the main detail view.
         * (Fulfills Requirement 7: Interactive Course Details)
         */
        renderDetailView() {
            return `
                <h3>${this.id}</h3>
                <p><strong>Title:</strong> ${this.title}</p>
                <p><strong>Department:</strong> ${this.department}</p>
                <p><strong>Level:</strong> ${this.level}</p>
                <p><strong>Credits:</strong> ${this.credits}</p>
                <p><strong>Instructor:</strong> ${this.instructor}</p>
                <p><strong>Semester:</strong> ${this.semester}</p>
                <p>${this.description}</p>
            `;
        }
    }

    // === 2. Load Course Data from JSON File ===
    fileInput.addEventListener('change', handleFileUpload);

    function handleFileUpload(event) {
        const file = event.target.files[0];
        if (!file) {
            return; // No file selected
        }

        const reader = new FileReader();
        
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                // Basic validation
                if (!Array.isArray(data)) {
                    throw new Error('Data is not an array.');
                }
                
                // Create Course objects (Requirement 3)
                allCourses = data.map(courseData => new Course(courseData));
                
                // Reset UI
                errorMessage.textContent = '';
                
                // === 4. Filtering Functionality (Dropdown Generation) ===
                populateFilters();
                
                // Initial render
                applyFiltersAndSort();

            } catch (error) {
                // === 6. Error Handling ===
                errorMessage.textContent = 'Invalid JSON file format.';
                console.error('Error parsing JSON:', error);
                resetUI();
            }
        };

        reader.onerror = () => {
            errorMessage.textContent = 'Error reading file.';
            resetUI();
        };

        reader.readAsText(file);
    }

    /**
     * Resets the UI to its initial state.
     */
    function resetUI() {
        allCourses = [];
        courseList.innerHTML = '';
        courseDetails.innerHTML = '<p>Please load a JSON file to see course data.</p>';
        // Reset filters
        filterDept.innerHTML = '<option value="All">All</option>';
        filterLevel.innerHTML = '<option value="All">All</option>';
        filterCredits.innerHTML = '<option value="All">All</option>';
        filterInstructor.innerHTML = '<option value="All">All</option>';
    }

    /**
     * === 4. Filtering Functionality (Dropdown Generation) ===
     * Populates filter dropdowns based on loaded course data using Set.
     */
    function populateFilters() {
        const departments = new Set();
        const levels = new Set();
        const credits = new Set();
        const instructors = new Set();

        allCourses.forEach(course => {
            departments.add(course.department);
            levels.add(course.level);
            credits.add(course.credits);
            instructors.add(course.instructor); // 'TBA' is already handled by class
        });

        // Helper function to populate a single dropdown
        const populateDropdown = (selectElement, valueSet) => {
            // Convert set to array, sort it, and add options
            const sortedValues = [...valueSet].sort((a, b) => {
                // Handle numeric vs. string sorting
                if (typeof a === 'number' && typeof b === 'number') {
                    return a - b;
                }
                return String(a).localeCompare(String(b));
            });

            // Clear old options (keep "All")
            selectElement.innerHTML = '<option value="All">All</option>';
            
            sortedValues.forEach(value => {
                const option = document.createElement('option');
                option.value = value;
                option.textContent = value;
                selectElement.appendChild(option);
            });
        };

        populateDropdown(filterDept, departments);
        populateDropdown(filterLevel, levels);
        populateDropdown(filterCredits, credits);
        populateDropdown(filterInstructor, instructors);
    }

    // === Add Event Listeners for Filtering and Sorting ===
    [filterDept, filterLevel, filterCredits, filterInstructor, sortBy].forEach(el => {
        el.addEventListener('change', applyFiltersAndSort);
    });

    /**
     * Main function to apply all filters and sorting, then re-render the list.
     */
    function applyFiltersAndSort() {
        // Get current filter values
        const dept = filterDept.value;
        const level = filterLevel.value;
        const credits = filterCredits.value;
        const instructor = filterInstructor.value;

        // === 4. Filtering Functionality (using .filter) ===
        let filteredCourses = allCourses.filter(course => {
            const deptMatch = (dept === 'All' || course.department === dept);
            // Use '==' for level/credits since dropdown value is string
            const levelMatch = (level === 'All' || course.level == level);
            const creditsMatch = (credits === 'All' || course.credits == credits);
            const instructorMatch = (instructor === 'All' || course.instructor === instructor);

            return deptMatch && levelMatch && creditsMatch && instructorMatch;
        });

        // === 5. Sorting Functionality (using .sort) ===
        const sortValue = sortBy.value;
        
        // Sort by Title or ID
        if (sortValue === 'id-az') {
            filteredCourses.sort((a, b) => a.id.localeCompare(b.id));
        } else if (sortValue === 'id-za') {
            filteredCourses.sort((a, b) => b.id.localeCompare(a.id));
        } else if (sortValue === 'title-az') {
            filteredCourses.sort((a, b) => a.title.localeCompare(b.title));
        } else if (sortValue === 'title-za') {
            filteredCourses.sort((a, b) => b.title.localeCompare(a.title));
        }
        // Sort by Semester (with Normalization)
        else if (sortValue === 'sem-early') {
            filteredCourses.sort((a, b) => semesterToValue(a.semester) - semesterToValue(b.semester));
        } else if (sortValue === 'sem-late') {
            filteredCourses.sort((a, b) => semesterToValue(b.semester) - semesterToValue(a.semester));
        }

        renderCourseList(filteredCourses);
    }

    /**
     * Renders the filtered and sorted courses into the list pane.
     */
    function renderCourseList(courses) {
        courseList.innerHTML = ''; // Clear previous list

        if (courses.length === 0) {
            courseList.innerHTML = '<p class="no-results">No courses match the criteria.</p>';
            courseDetails.innerHTML = ''; // Clear details
            currentCourseId = null;
            return;
        }

        courses.forEach(course => {
            const listItem = course.renderListItem();
            courseList.appendChild(listItem);
        });
        
        // --- 7. Interactive Course Details ---
        // By default, show details for the first item *or* the previously selected item
        let courseToShow = courses.find(c => c.id === currentCourseId);
        
        if (!courseToShow) {
            // If previously selected item is no longer in list, show the first item
            courseToShow = courses[0];
            currentCourseId = courseToShow.id;
        }

        courseDetails.innerHTML = courseToShow.renderDetailView();
        
        // Highlight the selected item in the list
        const selectedListItem = courseList.querySelector(`[data-id="${currentCourseId}"]`);
        if (selectedListItem) {
            selectedListItem.classList.add('selected');
        }
    }

    /**
     * === 5. Sorting Functionality (Normalization) ===
     * Converts a semester string (e.g., "Fall 2025") into a numeric value
     * for sorting.
     */
    function semesterToValue(semester) {
        const parts = semester.split(' ');
        if (parts.length !== 2) return 0; // Handle 'N/A' or errors

        const season = parts[0];
        const year = parseFloat(parts[1]);

        let seasonValue;
        switch (season) {
            case 'Winter': seasonValue = 0; break;
            case 'Spring': seasonValue = 1; break;
            case 'Summer': seasonValue = 2; break;
            case 'Fall':   seasonValue = 3; break;
            default:       seasonValue = 4;
        }

        // Creates a value like 2025.3 for Fall 2025
        return year + (seasonValue / 10);
    }
});